import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { getTodayCommitments } from "@/features/commitments/commitment-service";
import {
  notificationMessageRepository,
  settingsRepository,
} from "@/db/repositories";
import { toLocalDateKey } from "@/utils/dates";

const REMINDER_CHANNEL_ID = "commitment-reminders";
const REMINDER_KIND = "commitment-reminder";

export function setReminderNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureReminderChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: "Commitment reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: "#6EE7B7",
  });
}

export async function getReminderPermissionGranted(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const permissions = await Notifications.getPermissionsAsync();
  return permissions.granted;
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

function isReminderNotification(
  notification: Notifications.NotificationRequest,
) {
  return notification.content.data?.kind === REMINDER_KIND;
}

async function getScheduledReminderIds() {
  const notifications = await Notifications.getAllScheduledNotificationsAsync();
  return notifications
    .filter(isReminderNotification)
    .map((notification) => notification.identifier);
}

async function cancelReminderIds(reminderIds: string[]) {
  await Promise.all(
    reminderIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

async function cancelScheduledReminders() {
  await cancelReminderIds(await getScheduledReminderIds());
}

let reconciliationPromise: Promise<void> | null = null;
let reconciliationRequestedAgain = false;

function parseClockTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function calculateReminderTimes(
  startTime: string,
  endTime: string,
  intervalMinutes: number,
  now = new Date(),
): Date[] {
  const startMinute = parseClockTime(startTime);
  const endMinute = parseClockTime(endTime);
  if (
    startMinute == null ||
    endMinute == null ||
    endMinute <= startMinute ||
    !Number.isSafeInteger(intervalMinutes) ||
    intervalMinutes < 1
  ) {
    throw new Error("Reminder times or interval are invalid.");
  }

  const start = new Date(now);
  start.setHours(Math.floor(startMinute / 60), startMinute % 60, 0, 0);
  const end = new Date(now);
  end.setHours(Math.floor(endMinute / 60), endMinute % 60, 0, 0);

  const intervalMs = intervalMinutes * 60_000;
  const firstTime =
    start.getTime() > now.getTime()
      ? start.getTime()
      : start.getTime() +
        (Math.floor((now.getTime() - start.getTime()) / intervalMs) + 1) *
          intervalMs;

  const times: Date[] = [];
  for (
    let timestamp = firstTime;
    timestamp <= end.getTime();
    timestamp += intervalMs
  ) {
    times.push(new Date(timestamp));
  }
  return times;
}

async function reconcileReminderScheduleOnce(): Promise<void> {
  if (Platform.OS === "web") return;

  const settings = await settingsRepository.get();
  if (!settings || settings.reminder_enabled !== 1) {
    await cancelScheduledReminders();
    return;
  }

  const permissionGranted = await getReminderPermissionGranted();
  if (!permissionGranted) {
    await cancelScheduledReminders();
    return;
  }

  const commitments = await getTodayCommitments();
  const pendingCount = commitments.filter(
    (record) => record.status === "pending",
  ).length;
  if (pendingCount === 0) {
    await cancelScheduledReminders();
    return;
  }

  const times = calculateReminderTimes(
    settings.reminder_start_time,
    settings.reminder_end_time,
    settings.reminder_interval_minutes,
  );
  if (times.length === 0) {
    await cancelScheduledReminders();
    return;
  }

  await ensureReminderChannel();
  const messages = await notificationMessageRepository.list();
  const completedCount = commitments.length - pendingCount;
  const defaultMessage = `${completedCount} of ${commitments.length} activities completed today.`;

  const previousReminderIds = await getScheduledReminderIds();
  const scheduledIds: string[] = [];
  let nextMessageIndex =
    messages.length > 0
      ? settings.reminder_message_index % messages.length
      : 0;
  try {
    for (const date of times) {
      const message =
        messages.length > 0
          ? messages[nextMessageIndex].message
          : defaultMessage;
      if (messages.length > 0) {
        nextMessageIndex = (nextMessageIndex + 1) % messages.length;
      }
      scheduledIds.push(
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Commit",
            body: message,
            sound: "default",
            color: "#6EE7B7",
            data: {
              kind: REMINDER_KIND,
              date: toLocalDateKey(date),
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date,
            channelId: REMINDER_CHANNEL_ID,
          },
        }),
      );
    }
  } catch (error) {
    for (const id of scheduledIds) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch (cleanupError) {
        console.error(
          "Could not clean up a partially scheduled reminder.",
          cleanupError,
        );
      }
    }
    throw error;
  }

  await cancelReminderIds(previousReminderIds);
  if (messages.length > 0) {
    await settingsRepository.setNextReminderMessageIndex(nextMessageIndex);
  }
}

export function reconcileReminderSchedule(): Promise<void> {
  if (reconciliationPromise) {
    reconciliationRequestedAgain = true;
    return reconciliationPromise;
  }

  reconciliationPromise = (async () => {
    do {
      reconciliationRequestedAgain = false;
      await reconcileReminderScheduleOnce();
    } while (reconciliationRequestedAgain);
  })().finally(() => {
    reconciliationPromise = null;
    reconciliationRequestedAgain = false;
  });
  return reconciliationPromise;
}
