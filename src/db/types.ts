export type LifecycleStatus = "active" | "inactive" | "archived";
export type RecordStatus = "pending" | "completed" | "missed";
export type ScheduleMode = "automatic" | "custom";

export type Activity = {
  id: string;
  created_at: string;
  updated_at: string;
};

export type ActivityConfigVersion = {
  id: string;
  activity_id: string;
  version: number;
  name: string;
  description: string | null;
  target_value: number | null;
  target_unit: string | null;
  status: LifecycleStatus;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
};

export type ActivityConfigDay = {
  id: string;
  config_version_id: string;
  day_of_week: number;
};

export type TogetherGroup = {
  id: string;
  created_at: string;
  updated_at: string;
};

export type GroupConfigVersion = {
  id: string;
  group_id: string;
  version: number;
  name: string;
  schedule_mode: ScheduleMode;
  status: LifecycleStatus;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
};

export type DailyActivityRecord = {
  id: string;
  activity_id: string;
  config_version_id: string;
  config_status: LifecycleStatus;
  commitment_date: string;
  activity_name_snapshot: string;
  target_value_snapshot: number | null;
  target_unit_snapshot: string | null;
  status: RecordStatus;
  completed_at: string | null;
  current_streak_after: number | null;
  longest_streak_after: number | null;
  created_at: string;
  updated_at: string;
};

export type DailyGroupRecord = {
  id: string;
  group_id: string;
  config_version_id: string;
  evaluation_date: string;
  status: RecordStatus;
  completed_member_count: number;
  total_member_count: number;
  current_streak_after: number | null;
  longest_streak_after: number | null;
  created_at: string;
  updated_at: string;
};

export type AppSettings = {
  id: 1;
  reminder_enabled: number;
  reminder_start_time: string;
  reminder_end_time: string;
  reminder_interval_minutes: number;
  reminder_message_index: number;
  timezone_id: string;
  updated_at: string;
};

export type NotificationMessage = {
  id: string;
  message: string;
  position: number;
  created_at: string;
};

export type WidgetSlot = {
  slot_index: number;
  target_type: "activity" | "group";
  target_id: string;
  assigned_at: string;
};
