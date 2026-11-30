import { withTransaction } from "./client";
import type {
  Activity,
  ActivityConfigVersion,
  AppSettings,
  DailyActivityRecord,
  DailyGroupRecord,
  GroupConfigVersion,
  TogetherGroup,
} from "./types";

export const activityRepository = {
  async create(activity: Activity): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        "INSERT INTO activities (id, created_at, updated_at) VALUES (?, ?, ?)",
        activity.id,
        activity.created_at,
        activity.updated_at
      );
    });
  },

  async list(): Promise<Activity[]> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getAllAsync<Activity>(
      "SELECT id, created_at, updated_at FROM activities ORDER BY created_at"
    );
  },

  async get(id: string): Promise<Activity | null> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getFirstAsync<Activity>(
      "SELECT id, created_at, updated_at FROM activities WHERE id = ?",
      id
    );
  },
};

export const activityConfigRepository = {
  async create(config: ActivityConfigVersion, days: number[]): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        `INSERT INTO activity_config_versions
          (id, activity_id, version, name, description, target_value, target_unit,
           status, effective_from, effective_to, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        config.id,
        config.activity_id,
        config.version,
        config.name,
        config.description,
        config.target_value,
        config.target_unit,
        config.status,
        config.effective_from,
        config.effective_to,
        config.created_at
      );

      for (const day of days) {
        await db.runAsync(
          `INSERT INTO activity_config_days
           (id, config_version_id, day_of_week) VALUES (?, ?, ?)`,
          `${config.id}:${day}`,
          config.id,
          day
        );
      }
    });
  },
};

export const groupRepository = {
  async create(group: TogetherGroup): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        "INSERT INTO together_groups (id, created_at, updated_at) VALUES (?, ?, ?)",
        group.id,
        group.created_at,
        group.updated_at
      );
    });
  },

  async list(): Promise<TogetherGroup[]> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getAllAsync<TogetherGroup>(
      "SELECT id, created_at, updated_at FROM together_groups ORDER BY created_at"
    );
  },
};

export const groupConfigRepository = {
  async create(
    config: GroupConfigVersion,
    memberIds: string[],
    evaluationDays: number[]
  ): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        `INSERT INTO group_config_versions
          (id, group_id, version, name, schedule_mode, status,
           effective_from, effective_to, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        config.id,
        config.group_id,
        config.version,
        config.name,
        config.schedule_mode,
        config.status,
        config.effective_from,
        config.effective_to,
        config.created_at
      );

      for (const activityId of memberIds) {
        await db.runAsync(
          `INSERT INTO group_config_members
           (id, config_version_id, activity_id) VALUES (?, ?, ?)`,
          `${config.id}:${activityId}`,
          config.id,
          activityId
        );
      }

      for (const day of evaluationDays) {
        await db.runAsync(
          `INSERT INTO group_config_days
           (id, config_version_id, day_of_week) VALUES (?, ?, ?)`,
          `${config.id}:${day}`,
          config.id,
          day
        );
      }
    });
  },
};

export const dailyRecordRepository = {
  async createActivity(record: DailyActivityRecord): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        `INSERT OR IGNORE INTO daily_activity_records
          (id, activity_id, config_version_id, commitment_date,
           activity_name_snapshot, target_value_snapshot, target_unit_snapshot,
           status, completed_at, current_streak_after, longest_streak_after,
           created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        record.id,
        record.activity_id,
        record.config_version_id,
        record.commitment_date,
        record.activity_name_snapshot,
        record.target_value_snapshot,
        record.target_unit_snapshot,
        record.status,
        record.completed_at,
        record.current_streak_after,
        record.longest_streak_after,
        record.created_at,
        record.updated_at
      );
    });
  },

  async listForDate(date: string): Promise<DailyActivityRecord[]> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getAllAsync<DailyActivityRecord>(
      `SELECT * FROM daily_activity_records
       WHERE commitment_date = ? ORDER BY created_at`,
      date
    );
  },

  async listGroupsForDate(date: string): Promise<DailyGroupRecord[]> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getAllAsync<DailyGroupRecord>(
      `SELECT * FROM daily_group_records
       WHERE evaluation_date = ? ORDER BY created_at`,
      date
    );
  },
};

export const settingsRepository = {
  async get(): Promise<AppSettings | null> {
    const { getDatabase } = await import("./client");
    const db = await getDatabase();
    return db.getFirstAsync<AppSettings>("SELECT * FROM app_settings WHERE id = 1");
  },

  async save(settings: Omit<AppSettings, "id">): Promise<void> {
    await withTransaction(async (db) => {
      await db.runAsync(
        `INSERT INTO app_settings
          (id, reminder_enabled, reminder_start_time, reminder_end_time,
           reminder_interval_minutes, timezone_id, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           reminder_enabled = excluded.reminder_enabled,
           reminder_start_time = excluded.reminder_start_time,
           reminder_end_time = excluded.reminder_end_time,
           reminder_interval_minutes = excluded.reminder_interval_minutes,
           timezone_id = excluded.timezone_id,
           updated_at = excluded.updated_at`,
        settings.reminder_enabled,
        settings.reminder_start_time,
        settings.reminder_end_time,
        settings.reminder_interval_minutes,
        settings.timezone_id,
        settings.updated_at
      );
    });
  },
};
