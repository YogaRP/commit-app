import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { listActivities } from "@/features/activities/activity-service";
import { createGroup } from "@/features/groups/group-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function NewGroupScreen() {
  const [name, setName] = useState("");
  const [activities, setActivities] = useState<
    Awaited<ReturnType<typeof listActivities>>
  >([]);
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<"automatic" | "custom">(
    "automatic",
  );
  const [customDays, setCustomDays] = useState<number[]>([]);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      listActivities()
        .then((items) =>
          setActivities(
            items.filter((item) => item.config?.status === "active"),
          ),
        )
        .catch(() => setActivities([]));
    }, []),
  );

  const toggleMember = (activityId: string) => {
    setMemberIds((current) =>
      current.includes(activityId)
        ? current.filter((id) => id !== activityId)
        : [...current, activityId],
    );
  };

  const toggleDay = (day: number) => {
    setCustomDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort(),
    );
  };

  const save = async () => {
    setError("");
    try {
      await createGroup({ name, memberIds, scheduleMode, customDays });
      router.back();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not create group.",
      );
    }
  };

  return (
    <Screen>
      <ScrollView className="flex-1">
        <View className="gap-4 pb-8 pt-2">
        <ThemedText type="subtitle" className="text-2xl leading-8">
          New Together Streak
        </ThemedText>
        {error ? <ThemedText className="text-[#FF8A8A]">{error}</ThemedText> : null}
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Group name"
          placeholderTextColor="#AAB1BF"
          className="rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-3 text-[#F4F6FB]"
        />
        <ThemedText type="smallBold">Members</ThemedText>
        <View className="gap-2">
          {activities.map((activity) => {
            const selected = memberIds.includes(activity.id);
            return (
              <Pressable
                key={activity.id}
                className={`rounded-lg border p-3 ${
                  selected
                    ? "border-[#8DA2FB] bg-[#22262E]"
                    : "border-[#343A46] bg-transparent"
                }`}
                onPress={() => toggleMember(activity.id)}
              >
                <ThemedText type="small">
                  {activity.config?.name ?? "Unnamed activity"}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {activities.length === 0 ? (
          <ThemedText themeColor="textSecondary" type="small">
            Add at least two active activities first.
          </ThemedText>
        ) : null}
        <View className="flex-row gap-2">
          <Pressable
            className={`flex-1 items-center rounded-lg border p-2 ${
              scheduleMode === "automatic"
                ? "border-[#8DA2FB] bg-[#22262E]"
                : "border-[#343A46]"
            }`}
            onPress={() => setScheduleMode("automatic")}
          >
            <ThemedText type="small">Automatic</ThemedText>
          </Pressable>
          <Pressable
            className={`flex-1 items-center rounded-lg border p-2 ${
              scheduleMode === "custom"
                ? "border-[#8DA2FB] bg-[#22262E]"
                : "border-[#343A46]"
            }`}
            onPress={() => setScheduleMode("custom")}
          >
            <ThemedText type="small">Custom</ThemedText>
          </Pressable>
        </View>
        {scheduleMode === "custom" ? (
          <View className="flex-row flex-wrap gap-2">
            {dayNames.map((day, index) => {
              const dayNumber = index + 1;
              const selected = customDays.includes(dayNumber);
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
        ) : null}
        <Pressable
          className="min-h-12 items-center justify-center rounded-lg bg-[#8DA2FB]"
          onPress={save}
        >
          <ThemedText type="smallBold" className="text-[#0D1020]">
            Save group
          </ThemedText>
        </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
