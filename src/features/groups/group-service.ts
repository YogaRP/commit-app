import { withTransaction } from "@/db/client";
import type { GroupConfigVersion, LifecycleStatus, ScheduleMode } from "@/db/types";
import { isValidDateKey, toLocalDateKey, toUtcTimestamp } from "@/utils/dates";
import { refreshWidgets } from "@/features/widgets/widget-service";
import { reconcileTogetherStreaks } from "@/features/streaks/streak-service";

export type GroupInput = {
  name: string;
  memberIds: string[];
  scheduleMode: ScheduleMode;
  customDays: number[];
  effectiveFrom?: string;
};

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validateInput(input: GroupInput) {
  if (!input.name.trim()) throw new Error("Group name is required.");
  if (input.memberIds.length < 2) {
    throw new Error("A group requires at least two activities.");
  }
  if (new Set(input.memberIds).size !== input.memberIds.length) {
    throw new Error("Each activity may be selected only once.");
  }
  if (input.scheduleMode === "custom" && input.customDays.length === 0) {
    throw new Error("Select at least one evaluation day.");
  }
  if (input.effectiveFrom && !isValidDateKey(input.effectiveFrom)) {
    throw new Error("Effective date must use YYYY-MM-DD format.");
  }
}

export async function calculateAutomaticDays(
  memberIds: string[],
  date = toLocalDateKey()
): Promise<number[]> {
  if (memberIds.length < 2) return [];
  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  const schedules: number[][] = [];

  for (const activityId of memberIds) {
    const config = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM activity_config_versions
       WHERE activity_id = ?
         AND status = 'active'
         AND effective_from <= ?
         AND (effective_to IS NULL OR effective_to > ?)
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      activityId,
      date,
      date
    );
    if (!config) return [];
    const rows = await db.getAllAsync<{ day_of_week: number }>(
      "SELECT day_of_week FROM activity_config_days WHERE config_version_id = ?",
      config.id
    );
    schedules.push(rows.map((row) => row.day_of_week));
  }

  return schedules[0]?.filter((day) =>
    schedules.every((schedule) => schedule.includes(day))
  ) ?? [];
}

export async function createGroup(input: GroupInput) {
  validateInput(input);
  const now = toUtcTimestamp();
  const effectiveFrom = input.effectiveFrom ?? toLocalDateKey();
  const automaticDays = await calculateAutomaticDays(input.memberIds, effectiveFrom);
  if (automaticDays.length === 0) {
    throw new Error("The selected activities have no shared evaluation days.");
  }
  const resolvedDays =
    input.scheduleMode === "automatic"
      ? automaticDays
      : input.customDays.filter((day) => automaticDays.includes(day));

  if (input.scheduleMode === "custom" && resolvedDays.length !== input.customDays.length) {
    throw new Error("Custom evaluation days must be within every member's active schedule.");
  }

  await withTransaction(async (db) => {
    const groupId = createId("group");
    const configId = createId("group-config");
    await db.runAsync(
      "INSERT INTO together_groups (id, created_at, updated_at) VALUES (?, ?, ?)",
      groupId,
      now,
      now
    );
    await db.runAsync(
      `INSERT INTO group_config_versions
        (id, group_id, version, name, schedule_mode, status,
         effective_from, effective_to, created_at)
       VALUES (?, ?, 1, ?, ?, 'active', ?, NULL, ?)`,
      configId,
      groupId,
      input.name.trim(),
      input.scheduleMode,
      effectiveFrom,
      now
    );
    for (const activityId of input.memberIds) {
      await db.runAsync(
        "INSERT INTO group_config_members (id, config_version_id, activity_id) VALUES (?, ?, ?)",
        `${configId}:${activityId}`,
        configId,
        activityId
      );
    }
    for (const day of resolvedDays) {
      await db.runAsync(
        "INSERT INTO group_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
        `${configId}:${day}`,
        configId,
        day
      );
    }
  });
}

export async function listGroupRows() {
  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  const groups = await db.getAllAsync<{ id: string; created_at: string; updated_at: string }>(
    "SELECT id, created_at, updated_at FROM together_groups ORDER BY created_at DESC"
  );
  const rows = [];
  for (const group of groups) {
    const config = await db.getFirstAsync<GroupConfigVersion>(
      `SELECT * FROM group_config_versions
       WHERE group_id = ?
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      group.id
    );
    if (!config) continue;
    const members = await db.getAllAsync<{ activity_id: string }>(
      "SELECT activity_id FROM group_config_members WHERE config_version_id = ?",
      config.id
    );
    const days = await db.getAllAsync<{ day_of_week: number }>(
      "SELECT day_of_week FROM group_config_days WHERE config_version_id = ?",
      config.id
    );
    rows.push({
      ...group,
      config,
      memberIds: members.map((member) => member.activity_id),
      days: days.map((day) => day.day_of_week).sort(),
    });
  }
  return rows;
}

export async function updateGroup(groupId: string, input: GroupInput) {
  validateInput(input);
  const effectiveFrom = input.effectiveFrom ?? toLocalDateKey();
  const now = toUtcTimestamp();
  const automaticDays = await calculateAutomaticDays(input.memberIds, effectiveFrom);
  if (automaticDays.length === 0) {
    throw new Error("The selected activities have no shared evaluation days.");
  }
  const resolvedDays =
    input.scheduleMode === "automatic"
      ? automaticDays
      : input.customDays.filter((day) => automaticDays.includes(day));
  if (input.scheduleMode === "custom" && resolvedDays.length !== input.customDays.length) {
    throw new Error("Custom evaluation days must be within every member's active schedule.");
  }

  await withTransaction(async (db) => {
    const current = await db.getFirstAsync<GroupConfigVersion>(
      `SELECT * FROM group_config_versions
       WHERE group_id = ?
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      groupId
    );
    if (!current) throw new Error("Group configuration was not found.");
    if (effectiveFrom < current.effective_from) {
      throw new Error("The effective date cannot precede the current configuration.");
    }

    if (current.effective_from === effectiveFrom) {
      await db.runAsync(
        `UPDATE group_config_versions
         SET name = ?, schedule_mode = ?
         WHERE id = ?`,
        input.name.trim(),
        input.scheduleMode,
        current.id
      );
      await db.runAsync(
        "DELETE FROM group_config_members WHERE config_version_id = ?",
        current.id
      );
      await db.runAsync(
        "DELETE FROM group_config_days WHERE config_version_id = ?",
        current.id
      );
      for (const activityId of input.memberIds) {
        await db.runAsync(
          "INSERT INTO group_config_members (id, config_version_id, activity_id) VALUES (?, ?, ?)",
          `${current.id}:${activityId}`,
          current.id,
          activityId
        );
      }
      for (const day of resolvedDays) {
        await db.runAsync(
          "INSERT INTO group_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
          `${current.id}:${day}`,
          current.id,
          day
        );
      }
    } else {
      await db.runAsync(
        "UPDATE group_config_versions SET effective_to = ? WHERE id = ?",
        effectiveFrom,
        current.id
      );
      const configId = createId("group-config");
      await db.runAsync(
        `INSERT INTO group_config_versions
          (id, group_id, version, name, schedule_mode, status,
           effective_from, effective_to, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
        configId,
        groupId,
        current.version + 1,
        input.name.trim(),
        input.scheduleMode,
        current.status,
        effectiveFrom,
        now
      );
      for (const activityId of input.memberIds) {
        await db.runAsync(
          "INSERT INTO group_config_members (id, config_version_id, activity_id) VALUES (?, ?, ?)",
          `${configId}:${activityId}`,
          configId,
          activityId
        );
      }
      for (const day of resolvedDays) {
        await db.runAsync(
          "INSERT INTO group_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
          `${configId}:${day}`,
          configId,
          day
        );
      }
    }
    await db.runAsync(
      "UPDATE together_groups SET updated_at = ? WHERE id = ?",
      now,
      groupId
    );
  });
  await reconcileTogetherStreaks();
  await refreshWidgets();
}

export async function changeGroupStatus(
  groupId: string,
  status: LifecycleStatus,
  effectiveFrom = toLocalDateKey()
) {
  if (!isValidDateKey(effectiveFrom)) {
    throw new Error("Effective date must use YYYY-MM-DD format.");
  }
  await withTransaction(async (db) => {
    const current = await db.getFirstAsync<GroupConfigVersion>(
      `SELECT * FROM group_config_versions
       WHERE group_id = ?
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      groupId
    );
    if (!current) throw new Error("Group configuration was not found.");
    if (effectiveFrom < current.effective_from) {
      throw new Error("The effective date cannot precede the current configuration.");
    }
    if (current.effective_from === effectiveFrom) {
      await db.runAsync(
        "UPDATE group_config_versions SET status = ? WHERE id = ?",
        status,
        current.id
      );
      return;
    }
    await db.runAsync(
      "UPDATE group_config_versions SET effective_to = ? WHERE id = ?",
      effectiveFrom,
      current.id
    );
    const configId = createId("group-config");
    await db.runAsync(
      `INSERT INTO group_config_versions
        (id, group_id, version, name, schedule_mode, status,
         effective_from, effective_to, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      configId,
      groupId,
      current.version + 1,
      current.name,
      current.schedule_mode,
      status,
      effectiveFrom,
      toUtcTimestamp()
    );
    const memberRows = await db.getAllAsync<{ activity_id: string }>(
      "SELECT activity_id FROM group_config_members WHERE config_version_id = ?",
      current.id
    );
    const dayRows = await db.getAllAsync<{ day_of_week: number }>(
      "SELECT day_of_week FROM group_config_days WHERE config_version_id = ?",
      current.id
    );
    for (const member of memberRows) {
      await db.runAsync(
        "INSERT INTO group_config_members (id, config_version_id, activity_id) VALUES (?, ?, ?)",
        `${configId}:${member.activity_id}`,
        configId,
        member.activity_id
      );
    }
    for (const day of dayRows) {
      await db.runAsync(
        "INSERT INTO group_config_days (id, config_version_id, day_of_week) VALUES (?, ?, ?)",
        `${configId}:${day.day_of_week}`,
        configId,
        day.day_of_week
      );
    }
  });
  await reconcileTogetherStreaks();
  await refreshWidgets();
}

export async function deleteGroup(groupId: string): Promise<void> {
  await withTransaction(async (db) => {
    const group = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM together_groups WHERE id = ?",
      groupId,
    );
    if (!group) throw new Error("Group was not found.");

    await db.runAsync(
      `DELETE FROM daily_group_records
       WHERE group_id = ?`,
      groupId,
    );
    await db.runAsync(
      "DELETE FROM widget_slots WHERE target_type = 'group' AND target_id = ?",
      groupId,
    );
    await db.runAsync(
      "DELETE FROM group_config_versions WHERE group_id = ?",
      groupId,
    );
    await db.runAsync("DELETE FROM together_groups WHERE id = ?", groupId);
  });
  await refreshWidgets();
}
