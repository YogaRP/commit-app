import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, TextInput, View } from "react-native";

import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import { settingsRepository } from "@/db/repositories";
import { toUtcTimestamp } from "@/utils/dates";

export default function SettingsScreen() {
  const [enabled, setEnabled] = useState(true);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("20:00");
  const [interval, setInterval] = useState("60");
  const [error, setError] = useState("");

  useEffect(() => {
    settingsRepository.get().then((settings) => {
      if (!settings) return;
      setEnabled(settings.reminder_enabled === 1);
      setStartTime(settings.reminder_start_time);
      setEndTime(settings.reminder_end_time);
      setInterval(String(settings.reminder_interval_minutes));
    }).catch(() => undefined);
  }, []);

  const save = async () => {
    const minutes = Number(interval);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setError("Reminder interval must be greater than zero.");
      return;
    }
    setError("");
    await settingsRepository.save({
      reminder_enabled: enabled ? 1 : 0,
      reminder_start_time: startTime,
      reminder_end_time: endTime,
      reminder_interval_minutes: minutes,
      timezone_id: Intl.DateTimeFormat().resolvedOptions().timeZone,
      updated_at: toUtcTimestamp(),
    });
  };

  return (
    <Screen>
      <View style={styles.content}>
        <ThemedText type="title" style={styles.title}>Settings</ThemedText>
        <Card>
          <View style={styles.row}>
            <ThemedText>Reminders</ThemedText>
            <Switch value={enabled} onValueChange={setEnabled} />
          </View>
        </Card>
        <TextInput
          value={startTime}
          onChangeText={setStartTime}
          placeholder="Start time"
          placeholderTextColor={Colors.dark.textSecondary}
          style={styles.input}
        />
        <TextInput
          value={endTime}
          onChangeText={setEndTime}
          placeholder="End time"
          placeholderTextColor={Colors.dark.textSecondary}
          style={styles.input}
        />
        <TextInput
          value={interval}
          onChangeText={setInterval}
          placeholder="Interval in minutes"
          placeholderTextColor={Colors.dark.textSecondary}
          keyboardType="number-pad"
          style={styles.input}
        />
        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
        <Pressable style={styles.saveButton} onPress={save}>
          <ThemedText type="smallBold">Save settings</ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, gap: Spacing.three, paddingVertical: Spacing.three },
  title: { fontSize: 32, lineHeight: 40 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  input: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    color: Colors.dark.text,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#8DA2FB",
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
  },
  error: { color: "#FF8A8A" },
});
