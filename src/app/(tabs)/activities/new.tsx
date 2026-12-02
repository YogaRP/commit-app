import { useState } from "react";
import { router } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { createActivity } from "@/features/activities/activity-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const inputClass =
  "rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-3 text-[#F4F6FB]";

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
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView className="flex-1">
          <View className="gap-4 pb-8 pt-2">
          <ThemedText type="subtitle" className="text-2xl leading-8">
            New activity
          </ThemedText>
          {error ? <ThemedText className="text-[#FF8A8A]">{error}</ThemedText> : null}
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Activity name"
            placeholderTextColor="#AAB1BF"
            className={inputClass}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Description (optional)"
            placeholderTextColor="#AAB1BF"
            className={`${inputClass} min-h-24`}
            style={{ textAlignVertical: "top" }}
            multiline
          />
          <View className="flex-row gap-2">
            <TextInput
              value={targetValue}
              onChangeText={setTargetValue}
              placeholder="Target"
              placeholderTextColor="#AAB1BF"
              className={`${inputClass} flex-1`}
              keyboardType="decimal-pad"
            />
            <TextInput
              value={targetUnit}
              onChangeText={setTargetUnit}
              placeholder="Unit"
              placeholderTextColor="#AAB1BF"
              className={`${inputClass} flex-1`}
            />
          </View>
          <ThemedText type="smallBold">Active days</ThemedText>
          <View className="flex-row flex-wrap gap-2">
            <Pressable
              className="rounded-lg bg-[#22262E] px-3 py-2"
              onPress={() => setActiveDays([1, 2, 3, 4, 5])}
            >
              <ThemedText type="small">Weekdays</ThemedText>
            </Pressable>
            <Pressable
              className="rounded-lg bg-[#22262E] px-3 py-2"
              onPress={() => setActiveDays([6, 7])}
            >
              <ThemedText type="small">Weekend</ThemedText>
            </Pressable>
            <Pressable
              className="rounded-lg bg-[#22262E] px-3 py-2"
              onPress={() => setActiveDays([1, 2, 3, 4, 5, 6, 7])}
            >
              <ThemedText type="small">Every day</ThemedText>
            </Pressable>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {dayNames.map((day, index) => {
              const dayNumber = index + 1;
              const selected = activeDays.includes(dayNumber);
              return (
                <Pressable
                  key={day}
                  className={`h-11 w-[52px] items-center justify-center rounded-lg border ${
                    selected
                      ? "border-[#8DA2FB] bg-[#8DA2FB]"
                      : "border-[#343A46] bg-transparent"
                  }`}
                  onPress={() => toggleDay(dayNumber)}
                >
                  <ThemedText
                    type="small"
                    className={selected ? "text-[#0D1020]" : ""}
                  >
                    {day}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            className="min-h-12 items-center justify-center rounded-lg bg-[#8DA2FB]"
            onPress={save}
          >
            <ThemedText type="smallBold" className="text-[#0D1020]">
              Save activity
            </ThemedText>
          </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
