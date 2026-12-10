import { withTransaction } from "@/db/client";
import type { DailyActivityRecord } from "@/db/types";
import { recalculateIndividualStreak } from "@/features/streaks/streak-service";
import { reconcileTogetherStreaks } from "@/features/streaks/streak-service";
import { refreshWidgets } from "@/features/widgets/widget-service";
import { toLocalDateKey, toUtcTimestamp } from "@/utils/dates";

type CommitmentRow = DailyActivityRecord & {
  activity_name_snapshot: string;
};

function dayOfWeek(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00`);
  return date.getDay() === 0 ? 7 : date.getDay();
}

function dateRange(from: string, to: string) {
  const dates: string[] = [];
  const cursor = new Date(`${from}T12:00:00`);
  const end = new Date(`${to}T12:00:00`);
  if (cursor > end) return dates;

  while (cursor <= end) {
    dates.push(toLocalDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export async function reconcileCommittedDates(
  throughDate = toLocalDateKey(),
): Promise<void> {
  let missedActivities: string[] = [];
  await withTransaction(async (db) => {
    const boundaries = await db.getFirstAsync<{ earliest: string | null }>(
      `SELECT MIN(effective_from) AS earliest
       FROM activity_config_versions`,
    );
    if (!boundaries?.earliest) return;

    for (const date of dateRange(boundaries.earliest, throughDate)) {
      const configs = await db.getAllAsync<{
        activity_id: string;
        config_id: string;
        name: string;
        target_value: number | null;
        target_unit: string | null;
      }>(
        `SELECT
           acv.activity_id AS activity_id,
           acv.id AS config_id,
           acv.name AS name,
           acv.target_value AS target_value,
           acv.target_unit AS target_unit
         FROM activity_config_versions acv
         WHERE acv.status = 'active'
           AND acv.effective_from <= ?
           AND (acv.effective_to IS NULL OR acv.effective_to > ?)`,
        date,
        date,
      );

      for (const config of configs) {
        const scheduled = await db.getFirstAsync<{ day_of_week: number }>(
          `SELECT day_of_week
           FROM activity_config_days
           WHERE config_version_id = ? AND day_of_week = ?`,
          config.config_id,
          dayOfWeek(date),
        );
        if (!scheduled) continue;

        const existing = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM daily_activity_records
           WHERE activity_id = ? AND commitment_date = ?`,
          config.activity_id,
          date,
        );
        if (existing) continue;

        const now = toUtcTimestamp();
        await db.runAsync(
          `INSERT INTO daily_activity_records
            (id, activity_id, config_version_id, commitment_date,
             activity_name_snapshot, target_value_snapshot, target_unit_snapshot,
             status, completed_at, current_streak_after, longest_streak_after,
             created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, NULL, ?, ?)`,
          `daily-${config.activity_id}-${date}`,
          config.activity_id,
          config.config_id,
          date,
          config.name,
          config.target_value,
          config.target_unit,
          now,
          now,
        );
      }
    }

    await db.runAsync(
      `UPDATE daily_activity_records
       SET status = 'missed', updated_at = ?
       WHERE status = 'pending' AND commitment_date < ?`,
      toUtcTimestamp(),
      throughDate,
    );
    const missedRows = await db.getAllAsync<{ activity_id: string }>(
      `SELECT DISTINCT activity_id
       FROM daily_activity_records
       WHERE status = 'missed' AND commitment_date < ?`,
      throughDate,
    );
    missedActivities = missedRows.map((item) => item.activity_id);
  });
  for (const activityId of missedActivities) {
    await recalculateIndividualStreak(activityId);
  }
  await reconcileTogetherStreaks(throughDate);
}

export async function getTodayCommitments(
  date = toLocalDateKey(),
): Promise<CommitmentRow[]> {
  await reconcileCommittedDates(date);
  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  return db.getAllAsync<CommitmentRow>(
    `SELECT 
       dar.*, 
       acv.status AS config_status
     FROM daily_activity_records dar
     LEFT JOIN activity_config_versions acv ON dar.config_version_id = acv.id
     WHERE commitment_date = ?
     ORDER BY created_at`,
    date,
  );
}

export async function completeActivity(recordId: string): Promise<void> {
  let activityId = "";
  await withTransaction(async (db) => {
    const record = await db.getFirstAsync<DailyActivityRecord>(
      "SELECT * FROM daily_activity_records WHERE id = ?",
      recordId,
    );
    if (!record) throw new Error("Commitment was not found.");
    if (record.commitment_date !== toLocalDateKey()) {
      throw new Error("Only today's commitment can be changed.");
    }
    if (record.status === "missed") {
      throw new Error("A closed commitment cannot be completed.");
    }
    if (record.status === "completed") return;
    activityId = record.activity_id;

    await db.runAsync(
      `UPDATE daily_activity_records
       SET status = 'completed', completed_at = ?, updated_at = ?
       WHERE id = ?`,
      toUtcTimestamp(),
      toUtcTimestamp(),
      recordId,
    );
  });
  if (activityId) {
    await recalculateIndividualStreak(activityId);
    await reconcileTogetherStreaks(toLocalDateKey());
    await refreshWidgets();
  }
}

export async function undoActivityCompletion(recordId: string): Promise<void> {
  let activityId = "";
  await withTransaction(async (db) => {
    const record = await db.getFirstAsync<DailyActivityRecord>(
      "SELECT * FROM daily_activity_records WHERE id = ?",
      recordId,
    );
    if (!record) throw new Error("Commitment was not found.");
    if (record.commitment_date !== toLocalDateKey()) {
      throw new Error("Only today's commitment can be changed.");
    }
    if (record.status !== "completed") return;
    activityId = record.activity_id;

    await db.runAsync(
      `UPDATE daily_activity_records
       SET status = 'pending', completed_at = NULL, updated_at = ?
       WHERE id = ?`,
      toUtcTimestamp(),
      recordId,
    );
  });
  if (activityId) {
    await recalculateIndividualStreak(activityId);
    await reconcileTogetherStreaks(toLocalDateKey());
    await refreshWidgets();
  }
}
