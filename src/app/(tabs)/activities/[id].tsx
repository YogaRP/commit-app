import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  Archive,
  CalendarDays,
  Check,
  Circle,
  Clock3,
  RotateCcw,
  Save,
  Target,
} from "lucide-react-native";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import {
  changeActivityStatus,
  listActivities,
  updateActivity,
} from "@/features/activities/activity-service";
import { reconcileReminderSchedule } from "@/features/reminders/reminder-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const inputClass =
  "rounded-2xl border border-[#34363A] bg-[#111214] px-4 py-3.5 text-base text-[#F4F6FB]";

export default function EditActivityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [targetUnit, setTargetUnit] = useState("");
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [status, setStatus] = useState<"active" | "inactive" | "archived">(
    "active",
  );
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      listActivities()
        .then((items) => {
          const item = items.find((activity) => activity.id === id);
          if (!item?.config) return;
          setName(item.config.name);
          setDescription(item.config.description ?? "");
          setTargetValue(item.config.target_value?.toString() ?? "");
          setTargetUnit(item.config.target_unit ?? "");
          setActiveDays(item.days);
          setStatus(item.config.status);
        })
        .catch(() => setError("Could not load this activity."));
    }, [id]),
  );

  const toggleDay = (day: number) => {
    setActiveDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort(),
    );
  };

  const save = async () => {
    if (!id) return;
    setError("");
    try {
      await updateActivity(id, {
        name,
        description,
        targetValue: targetValue === "" ? undefined : Number(targetValue),
        targetUnit,
        activeDays,
      });
      router.back();
      reconcileReminderSchedule().catch((caught) => {
        console.error(
          "Activity updated, but reminders could not be refreshed.",
          caught,
        );
        Alert.alert(
          "Reminder update failed",
          "The activity was updated, but its reminder schedule could not be refreshed. Reopen the app or Settings to retry.",
        );
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not save activity.",
      );
    }
  };

  const setLifecycle = async (
    nextStatus: "active" | "inactive" | "archived",
  ) => {
    if (!id) return;
    setError("");
    try {
      await changeActivityStatus(id, nextStatus);
      setStatus(nextStatus);
      reconcileReminderSchedule().catch((caught) => {
        console.error(
          "Activity status changed, but reminders could not be refreshed.",
          caught,
        );
        Alert.alert(
          "Reminder update failed",
          "The activity status changed, but its reminder schedule could not be refreshed. Reopen the app or Settings to retry.",
        );
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not update activity.",
      );
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 16, paddingTop: 8, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#1D1E21]">
              <Circle size={25} color="#68E39B" strokeWidth={2.5} />
              <Check
                size={15}
                color="#68E39B"
                strokeWidth={3}
                style={{ position: "absolute" }}
              />
            </View>
            <View className="flex-1">
              <ThemedText type="title" className="text-[28px] leading-9">
                Edit Activity
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Update your details and schedule.
              </ThemedText>
            </View>
            <View
              className={`rounded-full px-3 py-1.5 ${
                status === "active" ? "bg-[#68E39B]/15" : "bg-[#28292C]"
              }`}
            >
              <ThemedText
                type="small"
                className={
                  status === "active" ? "text-[#68E39B]" : "text-[#AAB1BF]"
                }
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </ThemedText>
            </View>
          </View>

          <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
            <View className="gap-2">
              <ThemedText type="smallBold">Activity name</ThemedText>
              <TextInput
                accessibilityLabel="Activity name"
                value={name}
                onChangeText={setName}
                placeholder="Activity name"
                placeholderTextColor="#858B96"
                className={inputClass}
                returnKeyType="next"
                style={{
                  paddingLeft: "4px",
                }}
              />
            </View>
            <View className="gap-2">
              <ThemedText type="smallBold">
                Description{" "}
                <ThemedText themeColor="textSecondary">(optional)</ThemedText>
              </ThemedText>
              <TextInput
                accessibilityLabel="Description (optional)"
                value={description}
                onChangeText={setDescription}
                placeholder="What do you want to focus on?"
                placeholderTextColor="#858B96"
                className={`${inputClass} min-h-24`}
                style={{ textAlignVertical: "top", paddingLeft: "4px" }}
                multiline
              />
            </View>
          </View>

          <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
            <View className="flex-row items-center gap-2">
              <Target size={19} color="#68E39B" />
              <ThemedText type="smallBold">Optional target</ThemedText>
            </View>
            <View className="flex-row gap-3">
              <TextInput
                accessibilityLabel="Target value"
                value={targetValue}
                onChangeText={setTargetValue}
                placeholder="Amount"
                placeholderTextColor="#858B96"
                className={`${inputClass} min-w-0 flex-1`}
                keyboardType="decimal-pad"
                style={{
                  paddingLeft: "4px",
                }}
              />
              <TextInput
                accessibilityLabel="Target unit"
                value={targetUnit}
                onChangeText={setTargetUnit}
                placeholder="Unit (e.g. pages)"
                placeholderTextColor="#858B96"
                className={`${inputClass} min-w-0 flex-1`}
                style={{
                  paddingLeft: "4px",
                }}
              />
            </View>
          </View>

          <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
            <View className="flex-row items-center gap-2">
              <CalendarDays size={19} color="#68E39B" />
              <ThemedText type="smallBold">Schedule</ThemedText>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {[
                { label: "Weekdays", days: [1, 2, 3, 4, 5] },
                { label: "Weekend", days: [6, 7] },
                { label: "Every day", days: [1, 2, 3, 4, 5, 6, 7] },
              ].map(({ label, days }) => {
                const selected =
                  days.length === activeDays.length &&
                  days.every((day) => activeDays.includes(day));
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className={`rounded-full border px-3.5 py-2 ${
                      selected
                        ? "border-[#68E39B] bg-[#68E39B]/15"
                        : "border-[#34363A] bg-[#111214]"
                    }`}
                    onPress={() => setActiveDays(days)}
                  >
                    <ThemedText
                      type="small"
                      className={selected ? "text-[#68E39B]" : "text-[#AAB1BF]"}
                    >
                      {label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
            <View className="flex-row gap-2">
              {dayNames.map((day, index) => {
                const dayNumber = index + 1;
                const selected = activeDays.includes(dayNumber);
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="button"
                    accessibilityLabel={day}
                    accessibilityState={{ selected }}
                    className={`h-10 min-w-0 flex-1 items-center justify-center rounded-xl border ${
                      selected
                        ? "border-[#68E39B] bg-[#68E39B]"
                        : "border-[#34363A] bg-[#111214]"
                    }`}
                    onPress={() => toggleDay(dayNumber)}
                  >
                    <ThemedText
                      type="small"
                      className={selected ? "text-[#111318]" : "text-[#AAB1BF]"}
                    >
                      {day}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
            <View className="flex-row items-center gap-2">
              <Clock3 size={16} color="#858B96" />
              <ThemedText type="small" themeColor="textSecondary">
                Select the days you want this activity scheduled.
              </ThemedText>
            </View>
          </View>

          {error ? (
            <View className="rounded-2xl border border-[#713A3A] bg-[#281A1A] px-4 py-3">
              <ThemedText className="text-[#FF8A8A]">{error}</ThemedText>
            </View>
          ) : null}

          <View className="gap-2 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
            <ThemedText type="smallBold">Activity status</ThemedText>
            {status === "active" ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("inactive")}
              >
                <Clock3 size={18} color="#AAB1BF" />
                <ThemedText type="smallBold">Pause activity</ThemedText>
              </Pressable>
            ) : status === "inactive" ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("active")}
              >
                <RotateCcw size={18} color="#68E39B" />
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  Reactivate activity
                </ThemedText>
              </Pressable>
            ) : null}
            {status !== "archived" ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("archived")}
              >
                <Archive size={18} color="#AAB1BF" />
                <ThemedText type="smallBold">Archive activity</ThemedText>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("active")}
              >
                <RotateCcw size={18} color="#68E39B" />
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  Restore activity
                </ThemedText>
              </Pressable>
            )}
          </View>
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          className="min-h-[58px] flex-row items-center justify-center gap-2 rounded-full bg-[#68E39B]"
          onPress={save}
        >
          <Save size={20} color="#111318" strokeWidth={2.5} />
          <ThemedText type="smallBold" className="text-lg text-[#111318]">
            Save Changes
          </ThemedText>
        </Pressable>
      </KeyboardAvoidingView>
    </Screen>
  );
}
