export const migration001 = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_config_versions (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES activities(id),
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  target_value REAL,
  target_unit TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'inactive', 'archived')),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(activity_id, version),
  CHECK (effective_to IS NULL OR effective_to > effective_from)
);

CREATE TABLE IF NOT EXISTS activity_config_days (
  id TEXT PRIMARY KEY,
  config_version_id TEXT NOT NULL REFERENCES activity_config_versions(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  UNIQUE(config_version_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS together_groups (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS group_config_versions (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES together_groups(id),
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  schedule_mode TEXT NOT NULL CHECK (schedule_mode IN ('automatic', 'custom')),
  status TEXT NOT NULL CHECK (status IN ('active', 'inactive', 'archived')),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(group_id, version),
  CHECK (effective_to IS NULL OR effective_to > effective_from)
);

CREATE TABLE IF NOT EXISTS group_config_members (
  id TEXT PRIMARY KEY,
  config_version_id TEXT NOT NULL REFERENCES group_config_versions(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id),
  UNIQUE(config_version_id, activity_id)
);

CREATE TABLE IF NOT EXISTS group_config_days (
  id TEXT PRIMARY KEY,
  config_version_id TEXT NOT NULL REFERENCES group_config_versions(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  UNIQUE(config_version_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS daily_activity_records (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES activities(id),
  config_version_id TEXT NOT NULL REFERENCES activity_config_versions(id),
  commitment_date TEXT NOT NULL,
  activity_name_snapshot TEXT NOT NULL,
  target_value_snapshot REAL,
  target_unit_snapshot TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'missed')),
  completed_at TEXT,
  current_streak_after INTEGER,
  longest_streak_after INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(activity_id, commitment_date)
);

CREATE TABLE IF NOT EXISTS daily_group_records (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES together_groups(id),
  config_version_id TEXT NOT NULL REFERENCES group_config_versions(id),
  evaluation_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'missed')),
  completed_member_count INTEGER NOT NULL DEFAULT 0,
  total_member_count INTEGER NOT NULL,
  current_streak_after INTEGER,
  longest_streak_after INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(group_id, evaluation_date),
  CHECK (completed_member_count BETWEEN 0 AND total_member_count)
);

CREATE TABLE IF NOT EXISTS daily_group_record_items (
  id TEXT PRIMARY KEY,
  group_record_id TEXT NOT NULL REFERENCES daily_group_records(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id),
  daily_activity_record_id TEXT NOT NULL REFERENCES daily_activity_records(id),
  activity_name_snapshot TEXT NOT NULL,
  status_snapshot TEXT NOT NULL CHECK (status_snapshot IN ('pending', 'completed', 'missed')),
  UNIQUE(group_record_id, activity_id)
);

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  reminder_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminder_enabled IN (0, 1)),
  reminder_start_time TEXT NOT NULL DEFAULT '08:00',
  reminder_end_time TEXT NOT NULL DEFAULT '20:00',
  reminder_interval_minutes INTEGER NOT NULL DEFAULT 60 CHECK (reminder_interval_minutes > 0),
  timezone_id TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_config_effective
  ON activity_config_versions(activity_id, effective_from, effective_to);
CREATE INDEX IF NOT EXISTS idx_activity_records_date
  ON daily_activity_records(commitment_date);
CREATE INDEX IF NOT EXISTS idx_activity_records_activity_date
  ON daily_activity_records(activity_id, commitment_date);
CREATE INDEX IF NOT EXISTS idx_group_config_effective
  ON group_config_versions(group_id, effective_from, effective_to);
CREATE INDEX IF NOT EXISTS idx_group_records_date
  ON daily_group_records(evaluation_date);
CREATE INDEX IF NOT EXISTS idx_group_records_group_date
  ON daily_group_records(group_id, evaluation_date);
`;
