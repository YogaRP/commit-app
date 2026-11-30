import { activityConfigRepository, activityRepository } from "./repositories";
import type { Activity, ActivityConfigVersion } from "./types";

export async function seedDevelopmentDatabase(): Promise<void> {
  const now = new Date().toISOString();
  const activity: Activity = {
    id: "dev-activity",
    created_at: now,
    updated_at: now,
  };
  const config: ActivityConfigVersion = {
    id: "dev-activity-v1",
    activity_id: activity.id,
    version: 1,
    name: "Development sample activity",
    description: "Created by the development-only seed utility",
    target_value: null,
    target_unit: null,
    status: "active",
    effective_from: "2026-01-01",
    effective_to: null,
    created_at: now,
  };

  await activityRepository.create(activity);
  await activityConfigRepository.create(config, [1, 2, 3, 4, 5, 6, 7]);
}
