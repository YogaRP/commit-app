import { Platform } from "react-native";
import { withTransaction } from "@/db/client";
import type {
  ActivityConfigVersion,
  GroupConfigVersion,
  WidgetSlot,
} from "@/db/types";
import { toLocalDateKey, toUtcTimestamp } from "@/utils/dates";
import {
  getPlacedSlots,
  isPinSupported as isPinRequestSupported,
  isWidgetRuntimeAvailable,
  requestPin as requestWidgetPin,
  updateWidgetSnapshot,
} from "./widget-bridge";
import type { WidgetStreakProps } from "./streak-widget";
import type { WidgetLayout } from "./widget-layout";

export const MAX_WIDGET_SLOTS = 8;

export type WidgetTargetType = "activity" | "group";

export class WidgetSlotsFullError extends Error {
  constructor() {
    super("All 8 widget slots are in use.");
    this.name = "WidgetSlotsFullError";
  }
}

export type WidgetAssignmentResult = {
  slotIndex: number;
  isNewAssignment: boolean;
  slotWasPlaced: boolean;
};

export type WidgetSlotSummary = WidgetSlot & {
  target_name: string;
  availability: WidgetStreakProps["availability"];
};

function dayOfWeek(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00`);
  return date.getDay() === 0 ? 7 : date.getDay();
}

async function getSlotProps(
  slot: WidgetSlot | undefined,
  date: string,
): Promise<WidgetStreakProps | null> {
  if (!slot) return null;

  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();

  if (slot.target_type === "activity") {
    const config = await db.getFirstAsync<ActivityConfigVersion>(
      `SELECT * FROM activity_config_versions
       WHERE activity_id = ? AND effective_from <= ?
         AND (effective_to IS NULL OR effective_to > ?)
       ORDER BY effective_from DESC, version DESC LIMIT 1`,
      slot.target_id,
      date,
      date,
    );
    if (!config) {
      return {
        ...emptyProps(slot.slot_index),
        empty: false,
        kind: "activity",
        id: slot.target_id,
        name: "Item tidak tersedia",
        date,
        availability: "needs-update",
      };
    }

    const availability = config.status === "active" ? "active" : config.status;
    const [scheduled, todayRecord, streak] = await Promise.all([
      config.status === "active"
        ? db.getFirstAsync<{ day_of_week: number }>(
            `SELECT day_of_week FROM activity_config_days
             WHERE config_version_id = ? AND day_of_week = ?`,
            config.id,
            dayOfWeek(date),
          )
        : Promise.resolve(null),
      db.getFirstAsync<{ status: string }>(
        `SELECT status FROM daily_activity_records
         WHERE activity_id = ? AND commitment_date = ?`,
        slot.target_id,
        date,
      ),
      db.getFirstAsync<{ current: number | null }>(
        `SELECT current_streak_after AS current
         FROM daily_activity_records
         WHERE activity_id = ? AND commitment_date <= ?
           AND current_streak_after IS NOT NULL
         ORDER BY commitment_date DESC LIMIT 1`,
        slot.target_id,
        date,
      ),
    ]);

    const state =
      todayRecord?.status === "completed"
        ? "done"
        : !scheduled
          ? "rest"
          : (streak?.current ?? 0) > 0
            ? "pending"
            : "broken";

    return {
      slot: slot.slot_index,
      empty: false,
      kind: "activity",
      id: slot.target_id,
      name: config.name,
      currentStreak: availability === "active" ? (streak?.current ?? 0) : 0,
      state,
      date,
      availability,
    };
  }

  const config = await db.getFirstAsync<GroupConfigVersion>(
    `SELECT * FROM group_config_versions
     WHERE group_id = ? AND effective_from <= ?
       AND (effective_to IS NULL OR effective_to > ?)
     ORDER BY effective_from DESC, version DESC LIMIT 1`,
    slot.target_id,
    date,
    date,
  );
  if (!config) {
    return {
      ...emptyProps(slot.slot_index),
      empty: false,
      kind: "group",
      id: slot.target_id,
      name: "Item tidak tersedia",
      date,
      availability: "needs-update",
    };
  }

  const availability = config.status === "active" ? "active" : config.status;
  const [memberRows, scheduled, todayRecord, streak] = await Promise.all([
    db.getAllAsync<{ activity_id: string }>(
      `SELECT activity_id FROM group_config_members
       WHERE config_version_id = ? ORDER BY activity_id`,
      config.id,
    ),
    config.status === "active"
      ? db.getFirstAsync<{ day_of_week: number }>(
          `SELECT day_of_week FROM group_config_days
           WHERE config_version_id = ? AND day_of_week = ?`,
          config.id,
          dayOfWeek(date),
        )
      : Promise.resolve(null),
    db.getFirstAsync<{
      status: string;
      completed_member_count: number;
      total_member_count: number;
    }>(
      `SELECT status, completed_member_count, total_member_count
       FROM daily_group_records WHERE group_id = ? AND evaluation_date = ?`,
      slot.target_id,
      date,
    ),
    db.getFirstAsync<{ current: number | null }>(
      `SELECT current_streak_after AS current
       FROM daily_group_records
       WHERE group_id = ? AND evaluation_date <= ?
         AND current_streak_after IS NOT NULL
       ORDER BY evaluation_date DESC LIMIT 1`,
      slot.target_id,
      date,
    ),
  ]);
  const members: NonNullable<WidgetStreakProps["members"]> = [];

  for (const member of memberRows) {
    const [activityConfig, activityRecord] = await Promise.all([
      db.getFirstAsync<{ name: string }>(
        `SELECT name FROM activity_config_versions
         WHERE activity_id = ? AND effective_from <= ?
           AND (effective_to IS NULL OR effective_to > ?)
         ORDER BY effective_from DESC, version DESC LIMIT 1`,
        member.activity_id,
        date,
        date,
      ),
      db.getFirstAsync<{ name: string; status: string }>(
        `SELECT activity_name_snapshot AS name, status
         FROM daily_activity_records
         WHERE activity_id = ? AND commitment_date = ?`,
        member.activity_id,
        date,
      ),
    ]);
    members.push({
      name: activityRecord?.name ?? activityConfig?.name ?? "Activity",
      done: activityRecord?.status === "completed",
    });
  }

  const progress = {
    done:
      todayRecord?.completed_member_count ??
      members.filter((member) => member.done).length,
    total: todayRecord?.total_member_count ?? memberRows.length,
  };
  const state =
    todayRecord?.status === "completed"
      ? "done"
      : memberRows.length < 2
        ? "broken"
        : !scheduled
          ? "rest"
          : (streak?.current ?? 0) > 0
            ? "pending"
            : "broken";

  return {
    slot: slot.slot_index,
    empty: false,
    kind: "group",
    id: slot.target_id,
    name: config.name,
    currentStreak: availability === "active" ? (streak?.current ?? 0) : 0,
    state,
    date,
    availability: memberRows.length < 2 ? "needs-update" : availability,
    members,
    progress,
  };
}

function emptyProps(slot: number): WidgetStreakProps {
  return {
    slot,
    empty: true,
    kind: "activity",
    id: "",
    name: "",
    currentStreak: 0,
    state: "broken",
    date: "",
  };
}

export async function refreshWidgets(): Promise<void> {
  if (Platform.OS !== "android" || !isWidgetRuntimeAvailable()) return;

  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  const [slots, date] = await Promise.all([
    db.getAllAsync<WidgetSlot>(
      "SELECT slot_index, target_type, target_id, assigned_at FROM widget_slots",
    ),
    Promise.resolve(toLocalDateKey()),
  ]);
  const slotByIndex = new Map(slots.map((slot) => [slot.slot_index, slot]));

  for (let index = 1; index <= MAX_WIDGET_SLOTS; index += 1) {
    const props = await getSlotProps(slotByIndex.get(index), date);
    const snapshot = props ?? emptyProps(index);
    updateWidgetSnapshot(index, { ...snapshot, wide: false }, false);
    updateWidgetSnapshot(index, { ...snapshot, wide: true }, true);
  }
}

export async function addWidgetTarget(
  targetType: WidgetTargetType,
  targetId: string,
): Promise<WidgetAssignmentResult> {
  const placedSlots = new Set(syncPlacedSlots());
  const assignment = await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<{ slot_index: number }>(
      `SELECT slot_index FROM widget_slots
       WHERE target_type = ? AND target_id = ?`,
      targetType,
      targetId,
    );
    if (existing) {
      const slotWasPlaced = placedSlots.has(existing.slot_index);
      if (slotWasPlaced) {
        await db.runAsync(
          "UPDATE widget_slots SET was_placed = 1 WHERE slot_index = ?",
          existing.slot_index,
        );
      }
      return {
        slotIndex: existing.slot_index,
        isNewAssignment: false,
        slotWasPlaced,
      };
    }

    const occupied = await db.getAllAsync<{ slot_index: number }>(
      "SELECT slot_index FROM widget_slots ORDER BY slot_index",
    );
    const occupiedSet = new Set(occupied.map((slot) => slot.slot_index));
    const availableSlots = Array.from(
      { length: MAX_WIDGET_SLOTS },
      (_, index) => index + 1,
    ).filter((index) => !occupiedSet.has(index));
    const availableSlot =
      availableSlots.find((index) => !placedSlots.has(index)) ??
      availableSlots.find((index) => placedSlots.has(index));
    if (availableSlot === undefined) {
      throw new WidgetSlotsFullError();
    }

    await db.runAsync(
      `INSERT INTO widget_slots
       (slot_index, target_type, target_id, assigned_at, was_placed)
       VALUES (?, ?, ?, ?, ?)`,
      availableSlot,
      targetType,
      targetId,
      toUtcTimestamp(),
      placedSlots.has(availableSlot) ? 1 : 0,
    );
    return {
      slotIndex: availableSlot,
      isNewAssignment: true,
      slotWasPlaced: placedSlots.has(availableSlot),
    };
  });

  try {
    await refreshWidgets();
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(
      `Item was assigned to widget slot ${assignment.slotIndex}, but the widget could not be refreshed.${detail}`,
    );
  }
  return assignment;
}

export async function removeWidgetTarget(
  targetType: WidgetTargetType,
  targetId: string,
): Promise<void> {
  await withTransaction(async (db) => {
    await db.runAsync(
      "DELETE FROM widget_slots WHERE target_type = ? AND target_id = ?",
      targetType,
      targetId,
    );
  });
  try {
    await refreshWidgets();
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(
      `Widget assignment was removed, but the widget could not be refreshed.${detail}`,
    );
  }
}

export async function listWidgetSlots(): Promise<WidgetSlotSummary[]> {
  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  const slots = await db.getAllAsync<WidgetSlot>(
    "SELECT slot_index, target_type, target_id, assigned_at FROM widget_slots ORDER BY slot_index",
  );
  const date = toLocalDateKey();
  const summaries: WidgetSlotSummary[] = [];

  for (const slot of slots) {
    if (slot.target_type === "activity") {
      const config = await db.getFirstAsync<
        Pick<ActivityConfigVersion, "name" | "status">
      >(
        `SELECT name, status FROM activity_config_versions
         WHERE activity_id = ? AND effective_from <= ?
           AND (effective_to IS NULL OR effective_to > ?)
         ORDER BY effective_from DESC, version DESC LIMIT 1`,
        slot.target_id,
        date,
        date,
      );
      summaries.push({
        ...slot,
        target_name: config?.name ?? "Item tidak tersedia",
        availability: config
          ? config.status === "active"
            ? "active"
            : config.status
          : "needs-update",
      });
    } else {
      const config = await db.getFirstAsync<
        Pick<GroupConfigVersion, "name" | "status">
      >(
        `SELECT name, status FROM group_config_versions
         WHERE group_id = ? AND effective_from <= ?
           AND (effective_to IS NULL OR effective_to > ?)
         ORDER BY effective_from DESC, version DESC LIMIT 1`,
        slot.target_id,
        date,
        date,
      );
      summaries.push({
        ...slot,
        target_name: config?.name ?? "Item tidak tersedia",
        availability: config
          ? config.status === "active"
            ? "active"
            : config.status
          : "needs-update",
      });
    }
  }

  return summaries;
}

export async function getWidgetSlotTarget(slotIndex: number) {
  const { getDatabase } = await import("@/db/client");
  const db = await getDatabase();
  return db.getFirstAsync<WidgetSlot>(
    `SELECT slot_index, target_type, target_id, assigned_at
     FROM widget_slots WHERE slot_index = ?`,
    slotIndex,
  );
}

export function isPinSupported() {
  return Platform.OS === "android" && isPinRequestSupported();
}

export function requestPin(slotIndex: number, layout: WidgetLayout = "compact") {
  if (Platform.OS !== "android") return Promise.resolve(false);
  return requestWidgetPin(slotIndex, layout === "wide");
}

export function syncPlacedSlots(): number[] {
  if (Platform.OS !== "android") return [];
  return (getPlacedSlots() ?? []).filter(
    (slot) => Number.isInteger(slot) && slot >= 1 && slot <= MAX_WIDGET_SLOTS,
  );
}

export async function reconcileWidgetPlacements(): Promise<number[]> {
  if (Platform.OS !== "android") return [];

  const currentPlacedSlots = getPlacedSlots();
  if (currentPlacedSlots === null) return [];

  const placedSlots = currentPlacedSlots.filter(
    (slot) => Number.isInteger(slot) && slot >= 1 && slot <= MAX_WIDGET_SLOTS,
  );
  const placedSlotSet = new Set(placedSlots);
  const removedAssignments = await withTransaction(async (db) => {
    const assignments = await db.getAllAsync<{
      slot_index: number;
      was_placed: number;
    }>("SELECT slot_index, was_placed FROM widget_slots");
    const removed: number[] = [];

    for (const assignment of assignments) {
      if (placedSlotSet.has(assignment.slot_index)) {
        if (assignment.was_placed !== 1) {
          await db.runAsync(
            "UPDATE widget_slots SET was_placed = 1 WHERE slot_index = ?",
            assignment.slot_index,
          );
        }
      } else if (assignment.was_placed === 1) {
        await db.runAsync(
          "DELETE FROM widget_slots WHERE slot_index = ?",
          assignment.slot_index,
        );
        removed.push(assignment.slot_index);
      }
    }

    return removed;
  });

  if (removedAssignments.length > 0) {
    await refreshWidgets();
  }

  return placedSlots;
}
