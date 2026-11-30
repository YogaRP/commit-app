import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import { listActivities } from "@/features/activities/activity-service";
import { createGroup } from "@/features/groups/group-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function NewGroupScreen() {
  const [name, setName] = useState("");
  const [activities, setActivities] = useState<Awaited<ReturnType<typeof listActivities>>>([]);
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<"automatic" | "custom">("automatic");
  const [customDays, setCustomDays] = useState<number[]>([]);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      listActivities()
        .then((items) => setActivities(items.filter((item) => item.config?.status === "active")))
        .catch(() => setActivities([]));
    }, [])
  );

  const toggleMember = (activityId: string) => {
    setMemberIds((current) =>
      current.includes(activityId)
        ? current.filter((id) => id !== activityId)
        : [...current, activityId]
    );
  };

  const toggleDay = (day: number) => {
    setCustomDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort()
    );
  };

  const save = async () => {
    setError("");
    try {
      await createGroup({ name, memberIds, scheduleMode, customDays });
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create group.");
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.form}>
        <ThemedText type="subtitle">New Together Streak</ThemedText>
        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Group name"
          placeholderTextColor={Colors.dark.textSecondary}
          style={styles.input}
        />
        <ThemedText type="smallBold">Members</ThemedText>
        {activities.map((activity) => {
          const selected = memberIds.includes(activity.id);
          return (
            <Pressable
              key={activity.id}
              style={[styles.member, selected && styles.memberSelected]}
              onPress={() => toggleMember(activity.id)}>
              <ThemedText type="small">{activity.config?.name ?? "Unnamed activity"}</ThemedText>
            </Pressable>
          );
        })}
        {activities.length === 0 ? (
          <ThemedText themeColor="textSecondary" type="small">
            Add at least two active activities first.
          </ThemedText>
        ) : null}
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.mode, scheduleMode === "automatic" && styles.modeSelected]}
            onPress={() => setScheduleMode("automatic")}>
            <ThemedText type="small">Automatic</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.mode, scheduleMode === "custom" && styles.modeSelected]}
            onPress={() => setScheduleMode("custom")}>
            <ThemedText type="small">Custom</ThemedText>
          </Pressable>
        </View>
        {scheduleMode === "custom" ? (
          <View style={styles.days}>
            {dayNames.map((day, index) => {
              const dayNumber = index + 1;
              const selected = customDays.includes(dayNumber);
              return (
                <Pressable
                  key={day}
                  style={[styles.day, selected && styles.daySelected]}
                  onPress={() => toggleDay(dayNumber)}>
                  <ThemedText type="small" style={selected && styles.dayTextSelected}>{day}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <Pressable style={styles.saveButton} onPress={save}>
          <ThemedText type="smallBold">Save group</ThemedText>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three, paddingVertical: Spacing.three },
  input: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    color: Colors.dark.text,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  member: {
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    padding: Spacing.two,
  },
  memberSelected: { backgroundColor: Colors.dark.backgroundSelected, borderColor: "#8DA2FB" },
  modeRow: { flexDirection: "row", gap: Spacing.two },
  mode: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
  },
  modeSelected: { borderColor: "#8DA2FB", backgroundColor: Colors.dark.backgroundSelected },
  days: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  day: {
    width: 52,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: "#343A46",
  },
  daySelected: { backgroundColor: "#8DA2FB", borderColor: "#8DA2FB" },
  dayTextSelected: { color: "#0D1020" },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#8DA2FB",
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
  },
  error: { color: "#FF8A8A" },
});
