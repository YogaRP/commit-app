import { useEffect, useState } from "react";
import { Pressable, ScrollView, Switch, TextInput, View } from "react-native";

import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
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
      <ScrollView className="flex-1">
        <View className="gap-4 pb-8 pt-2">
          <ThemedText type="title" className="text-[32px] leading-10">
            Settings
          </ThemedText>
          <Card>
            <View className="flex-row items-center justify-between">
              <ThemedText>Reminders</ThemedText>
              <Switch value={enabled} onValueChange={setEnabled} />
            </View>
          </Card>
          <TextInput
            value={startTime}
            onChangeText={setStartTime}
            placeholder="Start time"
            placeholderTextColor="#AAB1BF"
            className="rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-2 text-[#F4F6FB]"
          />
          <TextInput
            value={endTime}
            onChangeText={setEndTime}
            placeholder="End time"
            placeholderTextColor="#AAB1BF"
            className="rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-2 text-[#F4F6FB]"
          />
          <TextInput
            value={interval}
            onChangeText={setInterval}
            placeholder="Interval in minutes"
            placeholderTextColor="#AAB1BF"
            keyboardType="number-pad"
            className="rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-2 text-[#F4F6FB]"
          />
          {error ? (
            <ThemedText className="text-[#FF8A8A]">{error}</ThemedText>
          ) : null}
          <Pressable
            className="min-h-12 items-center justify-center rounded-lg bg-[#8DA2FB]"
            onPress={save}
          >
            <ThemedText type="smallBold" className="text-[#0D1020]">
              Save settings
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
