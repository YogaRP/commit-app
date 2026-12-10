import { withTransaction } from "@/db/client";
import type { RecordStatus } from "@/db/types";
import { toLocalDateKey } from "@/utils/dates";

export type StreakEntry = {
  date: string;
  status: RecordStatus;
};

export type StreakResult = {
  current: number;
  longest: number;
  entries: Array<{ date: string; current: number; longest: number }>;
};

export function calculateIndividualStreak(
  entries: StreakEntry[],
  initialLongest = 0
): StreakResult {
  let current = 0;
  let longest = initialLongest;
  const snapshots: StreakResult["entries"] = [];

  for (const entry of [...entries].sort((a, b) => a.date.localeCompare(b.date))) {
    if (entry.status === "completed") {
      current += 1;
    } else if (entry.status === "missed") {
      current = 0;
    } else {
      snapshots.push({ date: entry.date, current, longest });
      continue;
    }

    longest = Math.max(longest, current);
    snapshots.push({ date: entry.date, current, longest });
  }

  return { current, longest, entries: snapshots };
}

export async function recalculateIndividualStreak(activityId: string) {
  await withTransaction(async (db) => {
    const records = await db.getAllAsync<StreakEntry & { id: string }>(
      `SELECT id, commitment_date AS date, status
       FROM daily_activity_records
       WHERE activity_id = ?
       ORDER BY commitment_date`,
      activityId
    );
    const result = calculateIndividualStreak(records);

    for (const snapshot of result.entries) {
      await db.runAsync(
        `UPDATE daily_activity_records
         SET current_streak_after = ?, longest_streak_after = ?, updated_at = updated_at
         WHERE activity_id = ? AND commitment_date = ?`,
        snapshot.current,
        snapshot.longest,
        activityId,
        snapshot.date
      );
    }
  });
}

export async function reconcileTogetherStreaks(
  throughDate = toLocalDateKey()
) {
  await withTransaction(async (db) => {
    const boundaries = await db.getFirstAsync<{ earliest: string | null }>(
      `SELECT MIN(effective_from) AS earliest
       FROM group_config_versions`
    );
    if (!boundaries?.earliest) return;

    const cursor = new Date(`${boundaries.earliest}T12:00:00`);
    const end = new Date(`${throughDate}T12:00:00`);
    while (cursor <= end) {
      const date = [
        cursor.getFullYear(),
        String(cursor.getMonth() + 1).padStart(2, "0"),
        String(cursor.getDate()).padStart(2, "0"),
      ].join("-");
      const dayOfWeek = cursor.getDay() === 0 ? 7 : cursor.getDay();

      const configs = await db.getAllAsync<{
        group_id: string;
        config_id: string;
      }>(
        `SELECT group_id, id AS config_id
         FROM group_config_versions
         WHERE status = 'active'
           AND effective_from <= ?
           AND (effective_to IS NULL OR effective_to > ?)`,
        date,
        date
      );

      for (const config of configs) {
        const evaluationDay = await db.getFirstAsync<{ day_of_week: number }>(
          `SELECT day_of_week FROM group_config_days
           WHERE config_version_id = ? AND day_of_week = ?`,
          config.config_id,
          dayOfWeek
        );
        if (!evaluationDay) {
          if (date === throughDate) {
            await db.runAsync(
              `DELETE FROM daily_group_records
               WHERE group_id = ? AND evaluation_date = ?`,
              config.group_id,
              date
            );
          }
          continue;
        }

        const memberRows = await db.getAllAsync<{
          activity_id: string;
        }>(
          `SELECT activity_id FROM group_config_members
           WHERE config_version_id = ?`,
          config.config_id
        );
        if (memberRows.length < 2) continue;

        const existing = await db.getFirstAsync<{ id: string; status: RecordStatus }>(
          `SELECT id, status FROM daily_group_records
           WHERE group_id = ? AND evaluation_date = ?`,
          config.group_id,
          date
        );
        if (existing && date !== throughDate) {
          if (existing.status === "pending") {
            await db.runAsync(
              `UPDATE daily_group_records
               SET status = 'missed', updated_at = ?
               WHERE id = ?`,
              new Date().toISOString(),
              existing.id
            );
          }
          continue;
        }
        const now = new Date().toISOString();
        const recordId = existing?.id ?? `group-daily-${config.group_id}-${date}`;
        let completedCount = 0;
        const memberStatuses: Array<{
          activityId: string;
          recordId: string;
          name: string;
          status: RecordStatus;
        }> = [];

        for (const member of memberRows) {
          const activityRecord = await db.getFirstAsync<{
            id: string;
            activity_name_snapshot: string;
            status: RecordStatus;
          }>(
            `SELECT id, activity_name_snapshot, status
             FROM daily_activity_records
             WHERE activity_id = ? AND commitment_date = ?`,
            member.activity_id,
            date
          );
          if (activityRecord) {
            memberStatuses.push({
              activityId: member.activity_id,
              recordId: activityRecord.id,
              name: activityRecord.activity_name_snapshot,
              status: activityRecord.status,
            });
            if (activityRecord.status === "completed") completedCount += 1;
          }
        }

        const status: RecordStatus =
          completedCount === memberRows.length
            ? "completed"
            : date < throughDate
              ? "missed"
              : "pending";

        if (existing) {
          await db.runAsync(
            `UPDATE daily_group_records
             SET config_version_id = ?, status = ?, completed_member_count = ?,
                 total_member_count = ?, updated_at = ?
             WHERE id = ?`,
            config.config_id,
            status,
            completedCount,
            memberRows.length,
            now,
            recordId
          );
          await db.runAsync(
            "DELETE FROM daily_group_record_items WHERE group_record_id = ?",
            recordId
          );
        } else {
          await db.runAsync(
            `INSERT INTO daily_group_records
              (id, group_id, config_version_id, evaluation_date, status,
               completed_member_count, total_member_count,
               current_streak_after, longest_streak_after, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
            recordId,
            config.group_id,
            config.config_id,
            date,
            status,
            completedCount,
            memberRows.length,
            now,
            now
          );
        }

        for (const member of memberStatuses) {
          await db.runAsync(
            `INSERT INTO daily_group_record_items
              (id, group_record_id, activity_id, daily_activity_record_id,
               activity_name_snapshot, status_snapshot)
             VALUES (?, ?, ?, ?, ?, ?)`,
            `${recordId}:${member.activityId}`,
            recordId,
            member.activityId,
            member.recordId,
            member.name,
            member.status
          );
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    const groupRows = await db.getAllAsync<{ group_id: string }>(
      `SELECT DISTINCT group_id FROM daily_group_records
       WHERE evaluation_date <= ?`,
      throughDate
    );
    for (const row of groupRows) {
      const records = await db.getAllAsync<StreakEntry & { id: string }>(
        `SELECT id, evaluation_date AS date, status
         FROM daily_group_records
         WHERE group_id = ?
         ORDER BY evaluation_date`,
        row.group_id
      );
      const result = calculateIndividualStreak(records);
      for (const snapshot of result.entries) {
        await db.runAsync(
          `UPDATE daily_group_records
           SET current_streak_after = ?, longest_streak_after = ?
           WHERE group_id = ? AND evaluation_date = ?`,
          snapshot.current,
          snapshot.longest,
          row.group_id,
          snapshot.date
        );
      }
    }
  });
}
