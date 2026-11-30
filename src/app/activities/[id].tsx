import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import {
  changeActivityStatus,
  listActivities,
  updateActivity,
} from "@/features/activities/activity-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function EditActivityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [targetUnit, setTargetUnit] = useState("");
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [status, setStatus] = useState<"active" | "inactive" | "archived">("active");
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
    }, [id])
  );

  const toggleDay = (day: number) => {
    setActiveDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort()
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
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save activity.");
    }
  };

  const setLifecycle = async (
    nextStatus: "active" | "inactive" | "archived"
  ) => {
    if (!id) return;
    setError("");
    try {
      await changeActivityStatus(id, nextStatus);
      setStatus(nextStatus);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update activity.");
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.form}>
          <ThemedText type="subtitle">Edit activity</ThemedText>
          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Activity name"
            placeholderTextColor={Colors.dark.textSecondary}
            style={styles.input}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Description (optional)"
            placeholderTextColor={Colors.dark.textSecondary}
            style={[styles.input, styles.multiline]}
            multiline
          />
          <View style={styles.targetRow}>
            <TextInput
              value={targetValue}
              onChangeText={setTargetValue}
              placeholder="Target"
              placeholderTextColor={Colors.dark.textSecondary}
              style={[styles.input, styles.targetInput]}
              keyboardType="decimal-pad"
            />
            <TextInput
              value={targetUnit}
              onChangeText={setTargetUnit}
              placeholder="Unit"
              placeholderTextColor={Colors.dark.textSecondary}
              style={[styles.input, styles.unitInput]}
            />
          </View>
          <View style={styles.days}>
            {dayNames.map((day, index) => {
              const dayNumber = index + 1;
              const selected = activeDays.includes(dayNumber);
              return (
                <Pressable
                  key={day}
                  style={[styles.day, selected && styles.daySelected]}
                  onPress={() => toggleDay(dayNumber)}>
                  <ThemedText type="small" style={selected && styles.dayTextSelected}>
                    {day}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.saveButton} onPress={save}>
            <ThemedText type="smallBold">Save changes</ThemedText>
          </Pressable>
          {status === "active" ? (
            <Pressable style={styles.secondaryButton} onPress={() => setLifecycle("inactive")}>
              <ThemedText type="smallBold">Deactivate</ThemedText>
            </Pressable>
          ) : null}
          {status === "inactive" ? (
            <Pressable style={styles.secondaryButton} onPress={() => setLifecycle("active")}>
              <ThemedText type="smallBold">Reactivate</ThemedText>
            </Pressable>
          ) : null}
          {status !== "archived" ? (
            <Pressable
              style={[styles.secondaryButton, styles.dangerButton]}
              onPress={() => setLifecycle("archived")}>
              <ThemedText type="smallBold">Archive</ThemedText>
            </Pressable>
          ) : (
            <Pressable style={styles.secondaryButton} onPress={() => setLifecycle("active")}>
              <ThemedText type="smallBold">Restore</ThemedText>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  multiline: { minHeight: 96, textAlignVertical: "top" },
  targetRow: { flexDirection: "row", gap: Spacing.two },
  targetInput: { flex: 1 },
  unitInput: { flex: 1 },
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
  secondaryButton: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
  },
  dangerButton: { borderColor: "#FF8A8A" },
  error: { color: "#FF8A8A" },
});
