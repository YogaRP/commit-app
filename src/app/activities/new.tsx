import { useState } from "react";
import { router } from "expo-router";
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
import { createActivity } from "@/features/activities/activity-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function NewActivityScreen() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [targetUnit, setTargetUnit] = useState("");
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [error, setError] = useState("");

  const toggleDay = (day: number) => {
    setActiveDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort(),
    );
  };

  const save = async () => {
    setError("");
    try {
      await createActivity({
        name,
        description,
        targetValue: targetValue === "" ? undefined : Number(targetValue),
        targetUnit,
        activeDays,
      });
      router.back();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not create activity.",
      );
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.form}>
          <ThemedText type="subtitle">New activity</ThemedText>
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
          <ThemedText type="smallBold">Active days</ThemedText>
          <View style={styles.presets}>
            <Pressable
              style={styles.preset}
              onPress={() => setActiveDays([1, 2, 3, 4, 5])}
            >
              <ThemedText type="small">Weekdays</ThemedText>
            </Pressable>
            <Pressable
              style={styles.preset}
              onPress={() => setActiveDays([6, 7])}
            >
              <ThemedText type="small">Weekend</ThemedText>
            </Pressable>
            <Pressable
              style={styles.preset}
              onPress={() => setActiveDays([1, 2, 3, 4, 5, 6, 7])}
            >
              <ThemedText type="small">Every day</ThemedText>
            </Pressable>
          </View>
          <View style={styles.days}>
            {dayNames.map((day, index) => {
              const dayNumber = index + 1;
              const selected = activeDays.includes(dayNumber);
              return (
                <Pressable
                  key={day}
                  style={[styles.day, selected && styles.daySelected]}
                  onPress={() => toggleDay(dayNumber)}
                >
                  <ThemedText
                    type="small"
                    style={selected && styles.dayTextSelected}
                  >
                    {day}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.saveButton} onPress={save}>
            <ThemedText type="smallBold">Save activity</ThemedText>
          </Pressable>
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
  presets: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  preset: {
    borderRadius: Spacing.two,
    backgroundColor: Colors.dark.backgroundSelected,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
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
