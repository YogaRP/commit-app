import { useCallback, useState } from "react";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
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
import {
  changeActivityStatus,
  listActivities,
  updateActivity,
} from "@/features/activities/activity-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const inputClass =
  "rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-3 text-[#F4F6FB]";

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
        <ScrollView className="flex-1">
          <View className="gap-4 pb-8 pt-2">
          <ThemedText type="subtitle" className="text-2xl leading-8">
            Edit activity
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
              Save changes
            </ThemedText>
          </Pressable>
          {status === "active" ? (
            <Pressable
              className="min-h-12 items-center justify-center rounded-lg border border-[#343A46]"
              onPress={() => setLifecycle("inactive")}
            >
              <ThemedText type="smallBold">Deactivate</ThemedText>
            </Pressable>
          ) : null}
          {status === "inactive" ? (
            <Pressable
              className="min-h-12 items-center justify-center rounded-lg border border-[#343A46]"
              onPress={() => setLifecycle("active")}
            >
              <ThemedText type="smallBold">Reactivate</ThemedText>
            </Pressable>
          ) : null}
          {status !== "archived" ? (
            <Pressable
              className="min-h-12 items-center justify-center rounded-lg border border-[#FF8A8A]"
              onPress={() => setLifecycle("archived")}
            >
              <ThemedText type="smallBold" className="text-[#FF8A8A]">
                Archive
              </ThemedText>
            </Pressable>
          ) : (
            <Pressable
              className="min-h-12 items-center justify-center rounded-lg border border-[#343A46]"
              onPress={() => setLifecycle("active")}
            >
              <ThemedText type="smallBold">Restore</ThemedText>
            </Pressable>
          )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
