import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Bell,
  Flame,
  MessageSquareText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react-native";
import {
  Alert,
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import {
  notificationMessageRepository,
  settingsRepository,
} from "@/db/repositories";
import type { NotificationMessage } from "@/db/types";
import {
  getReminderPermissionGranted,
  reconcileReminderSchedule,
  requestReminderPermission,
} from "@/features/reminders/reminder-service";
import { toUtcTimestamp } from "@/utils/dates";
import {
  listWidgetSlots,
  reconcileWidgetPlacements,
  removeWidgetTarget,
  type WidgetSlotSummary,
} from "@/features/widgets/widget-service";
import {
  recommendedWidgetLayout,
  widgetLayoutLabel,
} from "@/features/widgets/widget-layout";

type MessageDraft = Pick<NotificationMessage, "id" | "message">;

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
const fieldClass =
  "rounded-2xl border border-[#34363A] bg-[#111214] px-4 py-3 text-[#F4F6FB]";

const MAX_EDITING_MESSAGE_LENGTH = 50;

function createMessageId() {
  return `reminder-message-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function SettingsScreen() {
  const [enabled, setEnabled] = useState(true);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("20:00");
  const [interval, setInterval] = useState("60");
  const [messages, setMessages] = useState<MessageDraft[]>([]);
  const [widgetSlots, setWidgetSlots] = useState<WidgetSlotSummary[]>([]);
  const [placedWidgetSlots, setPlacedWidgetSlots] = useState<Set<number>>(
    new Set(),
  );
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [requestingPermission, setRequestingPermission] = useState(false);

  const refreshWidgetStatus = useCallback(async () => {
    try {
      const placedSlots = await reconcileWidgetPlacements();
      const slots = await listWidgetSlots();
      setWidgetSlots(slots);
      setPlacedWidgetSlots(new Set(placedSlots));
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load widget assignments.",
      );
    }
  }, []);

  useEffect(() => {
    Promise.all([
      settingsRepository.get(),
      notificationMessageRepository.list(),
      getReminderPermissionGranted(),
    ])
      .then(([settings, savedMessages, granted]) => {
        if (settings) {
          setEnabled(settings.reminder_enabled === 1);
          setStartTime(settings.reminder_start_time);
          setEndTime(settings.reminder_end_time);
          setInterval(String(settings.reminder_interval_minutes));
        }
        setMessages(savedMessages.map(({ id, message }) => ({ id, message })));
        setPermissionGranted(granted);
      })
      .catch((caught) => {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load reminder settings.",
        );
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshWidgetStatus();
    }, [refreshWidgetStatus]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshWidgetStatus();
    });
    return () => subscription.remove();
  }, [refreshWidgetStatus]);

  const updateMessage = (id: string, message: string) => {
    setMessages((current) =>
      current.map((item) => (item.id === id ? { ...item, message } : item)),
    );
  };

  const addMessage = () => {
    const message = { id: createMessageId(), message: "" };
    setMessages((current) => [...current, message]);
    setEditingMessageId(message.id);
  };

  const editingMessage = messages.find((item) => item.id === editingMessageId);

  const allowNotifications = async () => {
    setRequestingPermission(true);
    setError("");
    try {
      const granted = await requestReminderPermission();
      setPermissionGranted(granted);
      if (granted) {
        setEnabled(true);
      } else {
        setError(
          "Notification permission is off. Allow notifications for Commit in Android system settings.",
        );
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not request notification permission.",
      );
    } finally {
      setRequestingPermission(false);
    }
  };

  const save = async () => {
    const minutes = Number(interval);
    const startMatch = timePattern.exec(startTime);
    const endMatch = timePattern.exec(endTime);
    if (!startMatch || !endMatch) {
      setError("Enter start and end times in 24-hour HH:MM format.");
      return;
    }
    const startMinutes = Number(startMatch[1]) * 60 + Number(startMatch[2]);
    const endMinutes = Number(endMatch[1]) * 60 + Number(endMatch[2]);
    if (endMinutes <= startMinutes) {
      setError("End time must be later than start time on the same day.");
      return;
    }
    if (!Number.isSafeInteger(minutes) || minutes < 1) {
      setError(
        "Reminder interval must be a whole number of at least one minute.",
      );
      return;
    }

    setSaving(true);
    setError("");
    try {
      await settingsRepository.save(
        {
          reminder_enabled: enabled ? 1 : 0,
          reminder_start_time: startTime,
          reminder_end_time: endTime,
          reminder_interval_minutes: minutes,
          timezone_id: Intl.DateTimeFormat().resolvedOptions().timeZone,
          updated_at: toUtcTimestamp(),
        },
        messages
          .map(({ id, message }) => ({ id, message: message.trim() }))
          .filter((item) => item.message.length > 0),
      );
      router.push("/");
      reconcileReminderSchedule().catch((caught) => {
        console.error(
          "Reminder settings saved, but schedule refresh failed.",
          caught,
        );
        Alert.alert(
          "Reminder update failed",
          "Your settings were saved, but the reminder schedule could not be refreshed. Reopen the app to retry.",
        );
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save reminder settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ gap: 18, paddingTop: 8, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ThemedText type="title" className="text-[32px] leading-10">
          Settings
        </ThemedText>

        <View className="gap-3 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
          <View className="flex-row items-center gap-3">
            <Flame size={22} color="#F9A649" />
            <View className="min-w-0 flex-1">
              <ThemedText type="smallBold">
                Widgets · {widgetSlots.length}/8
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Add an activity or group from its menu. Android will offer to
                pin the widget directly. Short titles use the Compact (2x2)
                widget; long titles and groups use the Wide (4x2) widget. To
                switch size, remove and re-add the widget.
              </ThemedText>
            </View>
          </View>
          {widgetSlots.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              No widget items yet.
            </ThemedText>
          ) : (
            widgetSlots.map((slot) => (
              <View
                key={slot.slot_index}
                className="flex-row items-center gap-3 rounded-2xl bg-[#111214] px-3 py-2.5"
              >
                <View className="min-w-0 flex-1">
                  <ThemedText type="smallBold" numberOfLines={1}>
                    Commit Streak {slot.slot_index} · {slot.target_name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {slot.target_type === "group" ? "Group" : "Activity"} ·{" "}
                    {widgetLayoutLabel(
                      recommendedWidgetLayout(
                        slot.target_name,
                        slot.target_type,
                      ),
                    )}
                    {placedWidgetSlots.has(slot.slot_index)
                      ? " · On home screen"
                      : " · Waiting to be added"}
                    {slot.availability !== "active"
                      ? ` · ${slot.availability === "archived" ? "Archived" : slot.availability === "inactive" ? "Inactive" : "Needs update"}`
                      : ""}
                  </ThemedText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove Commit Streak ${slot.slot_index}`}
                  className="h-10 w-10 items-center justify-center rounded-full bg-[#2A1B1D]"
                  onPress={() => {
                    void removeWidgetTarget(slot.target_type, slot.target_id)
                      .then(refreshWidgetStatus)
                      .catch((caught) => {
                        setError(
                          caught instanceof Error
                            ? caught.message
                            : "Could not remove this widget item.",
                        );
                      });
                  }}
                >
                  <Trash2 size={17} color="#FF8A8A" />
                </Pressable>
              </View>
            ))
          )}
        </View>

        <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
          <View className="flex-row items-center gap-3">
            <Bell size={22} color="#68E39B" />
            <View className="min-w-0 flex-1">
              <ThemedText type="smallBold">Reminders</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Remind you about activities still due today.
              </ThemedText>
            </View>
            <Switch
              accessibilityLabel="Enable reminders"
              value={enabled}
              onValueChange={setEnabled}
            />
          </View>

          <View className="rounded-2xl bg-[#111214] p-3">
            <ThemedText type="smallBold">
              Notifications {permissionGranted ? "allowed" : "not allowed"}
            </ThemedText>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              className="mt-1"
            >
              Android may delay reminders because of Do Not Disturb, battery
              restrictions, or system scheduling.
            </ThemedText>
            {!permissionGranted ? (
              <Pressable
                accessibilityRole="button"
                className="mt-3 min-h-11 items-center justify-center rounded-xl bg-[#222326] px-3"
                disabled={requestingPermission}
                onPress={() => void allowNotifications()}
              >
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  {requestingPermission
                    ? "Requesting permission..."
                    : "Allow notifications"}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          <View className="gap-2">
            <ThemedText type="smallBold">Reminder window</ThemedText>
            <View className="flex-row gap-3">
              <View className="min-w-0 flex-1 gap-1">
                <ThemedText type="small" themeColor="textSecondary">
                  Start
                </ThemedText>
                <TextInput
                  accessibilityLabel="Reminder start time"
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="08:00"
                  placeholderTextColor="#858B96"
                  className={fieldClass}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  style={{ paddingLeft: "4px" }}
                />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <ThemedText type="small" themeColor="textSecondary">
                  End
                </ThemedText>
                <TextInput
                  accessibilityLabel="Reminder end time"
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="20:00"
                  placeholderTextColor="#858B96"
                  className={fieldClass}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  style={{ paddingLeft: "4px" }}
                />
              </View>
            </View>
          </View>

          <View className="gap-1">
            <ThemedText type="smallBold">Repeat every</ThemedText>
            <View className="flex-row items-center gap-3">
              <TextInput
                accessibilityLabel="Reminder interval in minutes"
                value={interval}
                onChangeText={setInterval}
                placeholder="60"
                placeholderTextColor="#858B96"
                keyboardType="number-pad"
                className={`${fieldClass} min-w-0 flex-1`}
                style={{ paddingLeft: "4px" }}
              />
              <ThemedText type="small" themeColor="textSecondary">
                minutes
              </ThemedText>
            </View>
          </View>
        </View>

        <View className="gap-3 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
          <View className="flex-row items-center gap-3">
            <MessageSquareText size={21} color="#9B70F5" />
            <View className="min-w-0 flex-1">
              <View className="flex-row justify-between">
                <ThemedText type="smallBold">Custom reminder text</ThemedText>
                <ThemedText type="default" className="text-[#68E39B] mr-4">
                  {messages.length} / 5
                </ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                Saved messages are used in order for each reminder. Leave the
                list empty to use a progress summary.
              </ThemedText>
            </View>
          </View>

          {messages.map((item, index) => (
            <View key={item.id} className="flex-row items-center gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit custom reminder message ${index + 1}`}
                className="min-h-12 min-w-0 flex-1 flex-row items-center gap-3 rounded-2xl border border-[#34363A] bg-[#111214] px-4 py-3"
                onPress={() => setEditingMessageId(item.id)}
              >
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  numberOfLines={2}
                  className="min-w-0 flex-1"
                >
                  {item.message || "Tap to write a reminder..."}
                </ThemedText>
                <Pencil size={17} color="#AAB1BF" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove custom reminder message ${index + 1}`}
                className="h-11 w-11 items-center justify-center rounded-full bg-[#2A1B1D]"
                onPress={() =>
                  setMessages((current) =>
                    current.filter((message) => message.id !== item.id),
                  )
                }
              >
                <Trash2 size={19} color="#FF8A8A" />
              </Pressable>
            </View>
          ))}

          <Pressable
            accessibilityRole="button"
            className="min-h-11 flex-row items-center justify-center gap-2 rounded-xl bg-[#222326]"
            onPress={addMessage}
            disabled={messages.length === 5}
          >
            {messages.length === 5 ? (
              <>
                <Ban size={19} color="#68E39B" />
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  Cannot add more custom text
                </ThemedText>
              </>
            ) : (
              <>
                <Plus size={19} color="#68E39B" />
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  Add custom text
                </ThemedText>
              </>
            )}
          </Pressable>
        </View>

        {error ? (
          <View className="rounded-2xl border border-[#713A3A] bg-[#281A1A] px-4 py-3">
            <ThemedText className="text-[#FF8A8A]">{error}</ThemedText>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          className="min-h-[54px] items-center justify-center rounded-full bg-[#68E39B]"
          disabled={saving}
          onPress={() => void save()}
        >
          <ThemedText type="smallBold" className="text-lg text-[#111318]">
            {saving ? "Saving..." : "Save settings"}
          </ThemedText>
        </Pressable>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={editingMessageId !== null}
        onRequestClose={() => setEditingMessageId(null)}
      >
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View className="flex-1 justify-center bg-black/70 px-5">
            <View className="gap-4 rounded-[26px] border border-[#34363A] bg-[#191A1C] p-5">
              <ThemedText type="smallBold">Write reminder message</ThemedText>
              <TextInput
                accessibilityLabel="Write reminder message"
                autoFocus
                value={editingMessage?.message ?? ""}
                onChangeText={(text) => {
                  if (editingMessageId) updateMessage(editingMessageId, text);
                }}
                placeholder="Write a reminder..."
                placeholderTextColor="#858B96"
                className={`${fieldClass} min-h-36 max-h-48 text-base`}
                multiline
                textAlignVertical="top"
                maxLength={50}
              />
              <ThemedText type="small" className="text-right">
                {editingMessage?.message.length} / {MAX_EDITING_MESSAGE_LENGTH}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                className="min-h-11 items-center justify-center rounded-xl bg-[#68E39B]"
                onPress={() => setEditingMessageId(null)}
              >
                <ThemedText type="smallBold" className="text-[#111318]">
                  Done
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}
