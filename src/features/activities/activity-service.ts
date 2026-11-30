import { withTransaction } from "@/db/client";
import { activityConfigRepository, activityRepository } from "@/db/repositories";
import type { ActivityConfigVersion, LifecycleStatus } from "@/db/types";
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
}

export async function listActivities() {
  return activityConfigRepository.listWithVersions();
}
