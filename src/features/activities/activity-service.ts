import { withTransaction } from "@/db/client";
import { activityConfigRepository } from "@/db/repositories";
import type {
  ActivityConfigVersion,
  GroupConfigVersion,
  LifecycleStatus,
} from "@/db/types";
import { reconcileTogetherStreaks } from "@/features/streaks/streak-service";
import { refreshWidgets } from "@/features/widgets/widget-service";
import { isValidDateKey, toLocalDateKey, toUtcTimestamp } from "@/utils/dates";

export type ActivityInput = {
  name: string;
  description?: string;
  targetValue?: number;
  targetUnit?: string;
  activeDays: number[];
  effectiveFrom?: string;
};

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validateInput(input: ActivityInput) {
  if (!input.name.trim()) {
    throw new Error("Activity name is required.");
  }
  if (input.activeDays.length === 0) {
    throw new Error("Select at least one active day.");
  }
  if (new Set(input.activeDays).size !== input.activeDays.length) {
    throw new Error("Duplicate active days are not allowed.");
  }
  if (input.activeDays.some((day) => day < 1 || day > 7)) {
    throw new Error("Active days must be between Monday and Sunday.");
  }
  if (
    input.targetValue !== undefined &&
    (!Number.isFinite(input.targetValue) || input.targetValue < 0)
  ) {
    throw new Error("Target value must be zero or greater.");
  }
  if (input.effectiveFrom && !isValidDateKey(input.effectiveFrom)) {
    throw new Error("Effective date must use YYYY-MM-DD format.");
  }
}

export async function createActivity(input: ActivityInput) {
  validateInput(input);
  const now = toUtcTimestamp();
  const activityId = createId("activity");
  const configId = createId("activity-config");

  await withTransaction(async (db) => {
    await db.runAsync(
      "INSERT INTO activities (id, created_at, updated_at) VALUES (?, ?, ?)",
      activityId,
      now,
      now
    );
    await db.runAsync(
      `INSERT INTO activity_config_versions
        (id, activity_id, version, name, description, target_value, target_unit,
         status, effective_from, effective_to, created_at)
       VALUES (?, ?, 1, ?, ?, ?, ?, 'active', ?, NULL, ?)`,
      configId,
      activityId,
      input.name.trim(),
      input.description?.trim() || null,
      input.targetValue ?? null,
      input.targetUnit?.trim() || null,
      input.effectiveFrom ?? toLocalDateKey(),
      now
    );
    for (const day of input.activeDays) {
      await db.runAsync(
        "INSERT INTO activity_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
        `${configId}:${day}`,
        configId,
        day
      );
    }
  });

  return activityId;
}

export async function updateActivity(activityId: string, input: ActivityInput) {
  validateInput(input);
  const effectiveFrom = input.effectiveFrom ?? toLocalDateKey();
  const now = toUtcTimestamp();

  await withTransaction(async (db) => {
    const current = await db.getFirstAsync<ActivityConfigVersion>(
      `SELECT * FROM activity_config_versions
       WHERE activity_id = ?
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      activityId
    );
    if (!current) {
      throw new Error("Activity configuration was not found.");
    }
    if (effectiveFrom < current.effective_from) {
      throw new Error("The effective date cannot precede the current configuration.");
    }

    const currentIsFuture = current.effective_from > effectiveFrom;
    if (currentIsFuture) {
      throw new Error("The effective date cannot precede the current configuration.");
    }
    if (current.effective_from === effectiveFrom) {
      await db.runAsync(
        `UPDATE activity_config_versions
         SET name = ?, description = ?, target_value = ?, target_unit = ?
         WHERE id = ?`,
        input.name.trim(),
        input.description?.trim() || null,
        input.targetValue ?? null,
        input.targetUnit?.trim() || null,
        current.id
      );
      await db.runAsync(
        "DELETE FROM activity_config_days WHERE config_version_id = ?",
        current.id
      );
      for (const day of input.activeDays) {
        await db.runAsync(
          "INSERT INTO activity_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
          `${current.id}:${day}`,
          current.id,
          day
        );
      }
      await db.runAsync(
        "UPDATE activities SET updated_at = ? WHERE id = ?",
        now,
        activityId
      );
      return;
    }

    await db.runAsync(
      "UPDATE activity_config_versions SET effective_to = ? WHERE id = ?",
      effectiveFrom,
      current.id
    );

    const configId = createId("activity-config");
    await db.runAsync(
      `INSERT INTO activity_config_versions
        (id, activity_id, version, name, description, target_value, target_unit,
         status, effective_from, effective_to, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      configId,
      activityId,
      current.version + 1,
      input.name.trim(),
      input.description?.trim() || null,
      input.targetValue ?? null,
      input.targetUnit?.trim() || null,
      current.status,
      effectiveFrom,
      now
    );
    for (const day of input.activeDays) {
      await db.runAsync(
        "INSERT INTO activity_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
        `${configId}:${day}`,
        configId,
        day
      );
    }
    await db.runAsync(
      "UPDATE activities SET updated_at = ? WHERE id = ?",
      now,
      activityId
    );
  });
  await reconcileTogetherStreaks();
  await refreshWidgets();
}

export async function changeActivityStatus(
  activityId: string,
  status: LifecycleStatus,
  effectiveFrom = toLocalDateKey()
) {
  if (!isValidDateKey(effectiveFrom)) {
    throw new Error("Effective date must use YYYY-MM-DD format.");
  }
  const now = toUtcTimestamp();

  await withTransaction(async (db) => {
    const current = await db.getFirstAsync<ActivityConfigVersion>(
      `SELECT * FROM activity_config_versions
       WHERE activity_id = ?
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      activityId
    );
    if (!current) {
      throw new Error("Activity configuration was not found.");
    }
    if (current.status === status && !current.effective_to) {
      return;
    }
    if (current.effective_from === effectiveFrom) {
      await db.runAsync(
        "UPDATE activity_config_versions SET status = ? WHERE id = ?",
        status,
        current.id
      );
      await db.runAsync(
        "UPDATE activities SET updated_at = ? WHERE id = ?",
        now,
        activityId
      );
      return;
    }

    await db.runAsync(
      "UPDATE activity_config_versions SET effective_to = ? WHERE id = ?",
      effectiveFrom,
      current.id
    );
    const configId = createId("activity-config");
    await db.runAsync(
      `INSERT INTO activity_config_versions
        (id, activity_id, version, name, description, target_value, target_unit,
         status, effective_from, effective_to, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      configId,
      activityId,
      current.version + 1,
      current.name,
      current.description,
      current.target_value,
      current.target_unit,
      status,
      effectiveFrom,
      now
    );
    const days = await activityConfigRepository.getDays(current.id);
    for (const day of days) {
      await db.runAsync(
        "INSERT INTO activity_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
        `${configId}:${day}`,
        configId,
        day
      );
    }
    await db.runAsync(
      "UPDATE activities SET updated_at = ? WHERE id = ?",
      now,
      activityId
    );
  });
  await reconcileTogetherStreaks();
  await refreshWidgets();
}

export async function deleteActivity(activityId: string): Promise<void> {
  const today = toLocalDateKey();
  const now = toUtcTimestamp();

  await withTransaction(async (db) => {
    const activity = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM activities WHERE id = ?",
      activityId,
    );
    if (!activity) throw new Error("Activity was not found.");

    const currentGroupConfigs = await db.getAllAsync<GroupConfigForDeletion>(
      `SELECT config.*
       FROM group_config_versions AS config
       WHERE config.id = (
         SELECT latest.id
         FROM group_config_versions AS latest
         WHERE latest.group_id = config.group_id
         ORDER BY latest.version DESC
         LIMIT 1
       )
         AND config.status != 'archived'
         AND EXISTS (
           SELECT 1 FROM group_config_members AS member
           WHERE member.config_version_id = config.id
             AND member.activity_id = ?
         )`,
      activityId,
    );

    for (const config of currentGroupConfigs) {
      const members = await db.getAllAsync<{ activity_id: string }>(
        `SELECT activity_id FROM group_config_members
         WHERE config_version_id = ? AND activity_id != ?`,
        config.id,
        activityId,
      );
      if (members.length >= 2) continue;

      if (config.effective_from >= today) {
        await db.runAsync(
          "UPDATE group_config_versions SET status = 'archived' WHERE id = ?",
          config.id,
        );
        await db.runAsync(
          "UPDATE together_groups SET updated_at = ? WHERE id = ?",
          now,
          config.group_id,
        );
        continue;
      }

      await db.runAsync(
        "UPDATE group_config_versions SET effective_to = ? WHERE id = ?",
        today,
        config.id,
      );
      const archivedConfigId = createId("group-config");
      await db.runAsync(
        `INSERT INTO group_config_versions
          (id, group_id, version, name, schedule_mode, status,
           effective_from, effective_to, created_at)
         VALUES (?, ?, ?, ?, ?, 'archived', ?, NULL, ?)`,
        archivedConfigId,
        config.group_id,
        config.version + 1,
        config.name,
        config.schedule_mode,
        today,
        now,
      );
      for (const member of members) {
        await db.runAsync(
          `INSERT INTO group_config_members
           (id, config_version_id, activity_id) VALUES (?, ?, ?)`,
          `${archivedConfigId}:${member.activity_id}`,
          archivedConfigId,
          member.activity_id,
        );
      }
      const days = await db.getAllAsync<{ day_of_week: number }>(
        "SELECT day_of_week FROM group_config_days WHERE config_version_id = ?",
        config.id,
      );
      for (const day of days) {
        await db.runAsync(
          `INSERT INTO group_config_days
           (id, config_version_id, day_of_week) VALUES (?, ?, ?)`,
          `${archivedConfigId}:${day.day_of_week}`,
          archivedConfigId,
          day.day_of_week,
        );
      }
      await db.runAsync(
        "UPDATE together_groups SET updated_at = ? WHERE id = ?",
        now,
        config.group_id,
      );
    }

    const affectedGroupRecords = await db.getAllAsync<{
      id: string;
      evaluation_date: string;
      total_member_count: number;
      completed_member_count: number;
      status_snapshot: string | null;
    }>(
      `SELECT record.id, record.evaluation_date, record.total_member_count,
              record.completed_member_count, item.status_snapshot
       FROM daily_group_records AS record
       JOIN group_config_members AS member
         ON member.config_version_id = record.config_version_id
        AND member.activity_id = ?
       LEFT JOIN daily_group_record_items AS item
         ON item.group_record_id = record.id
        AND item.activity_id = ?`,
      activityId,
      activityId,
    );
    for (const record of affectedGroupRecords) {
      const total = Math.max(0, record.total_member_count - 1);
      const completed = Math.max(
        0,
        record.completed_member_count -
          (record.status_snapshot === "completed" ? 1 : 0),
      );
      const status =
        total === 0
          ? "missed"
          : completed === total
            ? "completed"
            : record.evaluation_date < today
              ? "missed"
              : "pending";
      await db.runAsync(
        `UPDATE daily_group_records
         SET total_member_count = ?, completed_member_count = ?, status = ?,
             updated_at = ?
         WHERE id = ?`,
        total,
        completed,
        status,
        now,
        record.id,
      );
    }

    await db.runAsync(
      "DELETE FROM daily_group_record_items WHERE activity_id = ?",
      activityId,
    );
    await db.runAsync(
      "DELETE FROM group_config_members WHERE activity_id = ?",
      activityId,
    );
    await db.runAsync(
      "DELETE FROM daily_activity_records WHERE activity_id = ?",
      activityId,
    );
    await db.runAsync(
      "DELETE FROM widget_slots WHERE target_type = 'activity' AND target_id = ?",
      activityId,
    );
    await db.runAsync(
      "DELETE FROM activity_config_versions WHERE activity_id = ?",
      activityId,
    );
    await db.runAsync("DELETE FROM activities WHERE id = ?", activityId);
  });

  try {
    await reconcileTogetherStreaks(today);
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(
      `Activity was deleted, but group streaks could not be recalculated.${detail}`,
    );
  }
  try {
    await refreshWidgets();
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(
      `Activity was deleted, but widgets could not be refreshed.${detail}`,
    );
  }
}

type GroupConfigForDeletion = Pick<
  GroupConfigVersion,
  "id" | "group_id" | "version" | "name" | "schedule_mode" | "effective_from"
>;

export async function listActivities() {
  return activityConfigRepository.listWithVersions();
}
