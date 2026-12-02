import { useCallback, useState } from "react";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { listActivities } from "@/features/activities/activity-service";
import {
  changeGroupStatus,
  listGroupRows,
  updateGroup,
} from "@/features/groups/group-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function EditGroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("");
  const [activities, setActivities] = useState<
    Awaited<ReturnType<typeof listActivities>>
  >([]);
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<"automatic" | "custom">(
    "automatic",
  );
  const [customDays, setCustomDays] = useState<number[]>([]);
  const [status, setStatus] = useState<"active" | "inactive" | "archived">(
    "active",
  );
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      Promise.all([listActivities(), listGroupRows()])
        .then(([activityRows, groupRows]) => {
          setActivities(
            activityRows.filter((item) => item.config?.status === "active"),
          );
          const group = groupRows.find((item) => item.id === id);
          if (!group) return;
          setName(group.config.name);
          setMemberIds(group.memberIds);
          setScheduleMode(group.config.schedule_mode);
          setCustomDays(group.days);
          setStatus(group.config.status);
        })
        .catch(() => setError("Could not load this group."));
    }, [id]),
  );

  const toggleMember = (activityId: string) => {
    setMemberIds((current) =>
      current.includes(activityId)
        ? current.filter((item) => item !== activityId)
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
    if (!id) return;
    setError("");
    try {
      await updateGroup(id, { name, memberIds, scheduleMode, customDays });
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save group.");
    }
  };

  const setLifecycle = async (
    nextStatus: "active" | "inactive" | "archived",
  ) => {
    if (!id) return;
    setError("");
    try {
      await changeGroupStatus(id, nextStatus);
      setStatus(nextStatus);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not update group.",
      );
    }
  };

  return (
    <Screen>
      <ScrollView className="flex-1">
        <View className="gap-4 pb-8 pt-2">
        <ThemedText type="subtitle" className="text-2xl leading-8">
          Edit group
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
            Save changes
          </ThemedText>
        </Pressable>
        {status !== "archived" ? (
          <Pressable
            className="min-h-12 items-center justify-center rounded-lg border border-[#FF8A8A]"
            onPress={() => setLifecycle("archived")}
          >
            <ThemedText type="smallBold" className="text-[#FF8A8A]">
              Archive group
            </ThemedText>
          </Pressable>
        ) : (
          <Pressable
            className="min-h-12 items-center justify-center rounded-lg border border-[#343A46]"
            onPress={() => setLifecycle("active")}
          >
            <ThemedText type="smallBold">Restore group</ThemedText>
          </Pressable>
        )}
        </View>
      </ScrollView>
    </Screen>
  );
}
