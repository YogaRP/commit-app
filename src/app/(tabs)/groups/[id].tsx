import { useCallback, useEffect, useMemo, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  Archive,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Flame,
  ListChecks,
  RotateCcw,
  Save,
  UsersRound,
  Trash,
} from "lucide-react-native";
import {
  Alert,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  ToastAndroid,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { listActivities } from "@/features/activities/activity-service";
import {
  recommendedWidgetLayout,
  widgetPickerName,
} from "@/features/widgets/widget-layout";
import {
  addWidgetTarget,
  isPinSupported,
  listWidgetSlots,
  reconcileWidgetPlacements,
  requestPin,
  WidgetSlotsFullError,
} from "@/features/widgets/widget-service";
import {
  changeGroupStatus,
  deleteGroup,
  listGroupRows,
  updateGroup,
} from "@/features/groups/group-service";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const scheduleOptions = [
  {
    label: "Automatic",
    description: "Shared activity days",
    value: "automatic",
  },
  {
    label: "Custom",
    description: "Choose shared days",
    value: "custom",
  },
] as const;

function getSharedDays(
  memberIds: string[],
  activities: Awaited<ReturnType<typeof listActivities>>,
) {
  const selected = activities.filter((activity) =>
    memberIds.includes(activity.id),
  );
  if (selected.length < 2) return [];
  return selected[0].days.filter((day) =>
    selected.every((activity) => activity.days.includes(day)),
  );
}

function formatDays(days: number[]) {
  if (days.length === 7) return "Every day";
  return days.map((day) => dayNames[day - 1]).join(", ");
}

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
  const [widgetAdded, setWidgetAdded] = useState(false);
  const [widgetSlotIndex, setWidgetSlotIndex] = useState<number | null>(null);
  const [placedWidgetSlots, setPlacedWidgetSlots] = useState<Set<number>>(
    new Set(),
  );
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      reconcileWidgetPlacements()
        .then(async (placedSlots) => {
          const [activityRows, groupRows, widgetSlots] = await Promise.all([
            listActivities(),
            listGroupRows(),
            listWidgetSlots(),
          ]);
          return { activityRows, groupRows, widgetSlots, placedSlots };
        })
        .then(({ activityRows, groupRows, widgetSlots, placedSlots }) => {
          setActivities(
            activityRows.filter((item) => item.config?.status === "active"),
          );
          const group = groupRows.find((item) => item.id === id);
          if (!group) {
            setError("Could not find this group.");
            return;
          }
          setName(group.config.name);
          setMemberIds(group.memberIds);
          setScheduleMode(group.config.schedule_mode);
          setCustomDays(group.days);
          setStatus(group.config.status);
          const assignment = widgetSlots.find(
            (slot) =>
              slot.target_type === "group" && slot.target_id === group.id,
          );
          setWidgetAdded(assignment !== undefined);
          setWidgetSlotIndex(assignment?.slot_index ?? null);
          setPlacedWidgetSlots(new Set(placedSlots));
          setError("");
        })
        .catch((caught) =>
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not load this group.",
          ),
        );
    }, [id]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState !== "active") return;
      reconcileWidgetPlacements()
        .then(async (placedSlots) => ({
          widgetSlots: await listWidgetSlots(),
          placedSlots,
        }))
        .then(({ widgetSlots, placedSlots }) => {
          const assignment = widgetSlots.find(
            (slot) => slot.target_type === "group" && slot.target_id === id,
          );
          setWidgetAdded(assignment !== undefined);
          setWidgetSlotIndex(assignment?.slot_index ?? null);
          setPlacedWidgetSlots(new Set(placedSlots));
        })
        .catch((caught) =>
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not refresh widget status.",
          ),
        );
    });
    return () => subscription.remove();
  }, [id]);

  const sharedDays = useMemo(
    () => getSharedDays(memberIds, activities),
    [activities, memberIds],
  );
  const previewDays =
    scheduleMode === "automatic"
      ? sharedDays
      : customDays.filter((day) => sharedDays.includes(day));
  const widgetPlaced =
    widgetSlotIndex !== null && placedWidgetSlots.has(widgetSlotIndex);

  const toggleMember = (activityId: string) => {
    const nextMemberIds = memberIds.includes(activityId)
      ? memberIds.filter((item) => item !== activityId)
      : [...memberIds, activityId];
    setMemberIds(nextMemberIds);
    const nextSharedDays = getSharedDays(nextMemberIds, activities);
    setCustomDays((current) =>
      current.filter((day) => nextSharedDays.includes(day)),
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
      await updateGroup(id, {
        name,
        memberIds,
        scheduleMode,
        customDays: customDays.filter((day) => sharedDays.includes(day)),
      });
      router.back();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not save group.",
      );
    }
  };

  const toggleWidget = async () => {
    if (!id) return;
    if (widgetPlaced) return;
    setError("");
    try {
      const assignment = await addWidgetTarget("group", id);
      const pinLayout = recommendedWidgetLayout(name, "group");
      const pickerName = widgetPickerName(assignment.slotIndex, pinLayout);
      setWidgetAdded(true);
      setWidgetSlotIndex(assignment.slotIndex);
      if (assignment.isNewAssignment && assignment.slotWasPlaced) {
        ToastAndroid.show(
          `Empty home screen widget filled with ${name || "this group"}.`,
          ToastAndroid.SHORT,
        );
      } else if (
        !isPinSupported() ||
        !(await requestPin(assignment.slotIndex, pinLayout))
      ) {
        Alert.alert(
          "Add widget manually",
          `${pickerName} is assigned to ${name || "this group"}. Long-press your home screen, choose Widgets → Commit, then add ${pickerName}.`,
        );
      }
    } catch (caught) {
      if (caught instanceof WidgetSlotsFullError) {
        Alert.alert(
          "Widget slots full",
          "Remove an item from a widget slot before adding another.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Manage widgets",
              onPress: () => router.push("/settings"),
            },
          ],
        );
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not update this widget.",
        );
      }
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

  const confirmDeleteGroup = () => {
    if (!id) return;
    Alert.alert(
      "Delete group?",
      "This permanently deletes the group and its Together Streak history. Its activities will not be deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setError("");
              try {
                await deleteGroup(id);
                router.replace("/groups");
              } catch (caught) {
                setError(
                  caught instanceof Error
                    ? caught.message
                    : "Could not delete group.",
                );
              }
            })();
          },
        },
      ],
      { cancelable: true },
    );
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 18, paddingTop: 8, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-12 w-12 items-center justify-center rounded-full bg-[#1D1E21]"
              onPress={() => router.back()}
            >
              <ArrowLeft size={23} color="#F4F6FB" />
            </Pressable>
            <View className="min-w-0 flex-1">
              <ThemedText type="title" className="text-[28px] leading-9">
                Edit Group
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Update your group and evaluation schedule.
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

          <View className="gap-2 rounded-[24px] border border-[#2D3035] bg-[#191A1C] p-4">
            <ThemedText type="small" themeColor="textSecondary">
              Group name
            </ThemedText>
            <TextInput
              accessibilityLabel="Group name"
              value={name}
              onChangeText={setName}
              placeholder="Group name"
              placeholderTextColor="#858B96"
              className="text-xl leading-7 text-[#F4F6FB]"
              returnKeyType="done"
            />
          </View>

          <View className="gap-3">
            <ThemedText type="subtitle" className="text-xl leading-7">
              Group Settings
            </ThemedText>

            <View className="gap-3 rounded-[24px] border border-[#2D3035] bg-[#191A1C] p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#222326]">
                  <ListChecks size={21} color="#9B70F5" />
                </View>
                <View className="min-w-0 flex-1">
                  <ThemedText type="smallBold">Activities</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Choose activities for this group
                  </ThemedText>
                </View>
                <ThemedText type="smallBold" className="text-[#9B70F5]">
                  {memberIds.length} selected
                </ThemedText>
                <ChevronRight size={20} color="#AAB1BF" />
              </View>

              {activities.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Add at least two active activities before creating a group.
                </ThemedText>
              ) : (
                <View className="gap-2">
                  {activities.map((activity) => {
                    const selected = memberIds.includes(activity.id);
                    return (
                      <Pressable
                        key={activity.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        className={`min-h-12 flex-row items-center gap-3 rounded-2xl border px-3 ${
                          selected
                            ? "border-[#9B70F5] bg-[#28232F]"
                            : "border-[#34363A] bg-[#111214]"
                        }`}
                        onPress={() => toggleMember(activity.id)}
                      >
                        <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#222326]">
                          <CalendarDays size={17} color="#AAB1BF" />
                        </View>
                        <ThemedText
                          type="small"
                          className="min-w-0 flex-1"
                          numberOfLines={1}
                        >
                          {activity.config?.name ?? "Unnamed activity"}
                        </ThemedText>
                        {selected ? (
                          <View className="h-6 w-6 items-center justify-center rounded-full bg-[#9B70F5]">
                            <Check size={15} color="#111318" strokeWidth={3} />
                          </View>
                        ) : (
                          <Circle size={22} color="#626773" />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
              {memberIds.length > 0 && sharedDays.length === 0 ? (
                <ThemedText type="small" className="text-[#FFB36B]">
                  Selected activities need at least one shared active day.
                </ThemedText>
              ) : null}
            </View>

            <View className="gap-3 rounded-[24px] border border-[#2D3035] bg-[#191A1C] p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#222326]">
                  <CalendarDays size={21} color="#9B70F5" />
                </View>
                <View className="flex-1">
                  <ThemedText type="smallBold">Evaluation Schedule</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Choose when group progress is evaluated
                  </ThemedText>
                </View>
              </View>

              <View className="flex-row gap-2">
                {scheduleOptions.map((option) => {
                  const selected = scheduleMode === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      className={`min-h-[72px] flex-1 justify-center gap-1 rounded-2xl border px-3 ${
                        selected
                          ? "border-[#9B70F5] bg-[#28232F]"
                          : "border-[#34363A] bg-[#111214]"
                      }`}
                      onPress={() => setScheduleMode(option.value)}
                    >
                      <ThemedText
                        type="smallBold"
                        className={selected ? "text-[#C4A5FF]" : ""}
                      >
                        {option.label}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {option.description}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {scheduleMode === "automatic" ? (
                <View className="flex-row items-center gap-2 rounded-2xl bg-[#111214] px-3 py-3">
                  <Clock3 size={17} color="#AAB1BF" />
                  <ThemedText type="small" themeColor="textSecondary">
                    {sharedDays.length > 0
                      ? formatDays(sharedDays)
                      : "Select two activities with shared active days"}
                  </ThemedText>
                </View>
              ) : (
                <View className="gap-2">
                  <ThemedText type="small" themeColor="textSecondary">
                    Choose from the selected activities&apos; shared days
                  </ThemedText>
                  <View className="flex-row gap-2">
                    {sharedDays.length > 0 ? (
                      sharedDays.map((dayNumber) => {
                        const day = dayNames[dayNumber - 1];
                        const selected = customDays.includes(dayNumber);
                        return (
                          <Pressable
                            key={day}
                            accessibilityRole="checkbox"
                            accessibilityLabel={day}
                            accessibilityState={{ checked: selected }}
                            className={`h-10 min-w-0 flex-1 items-center justify-center rounded-xl border ${
                              selected
                                ? "border-[#9B70F5] bg-[#9B70F5]"
                                : "border-[#34363A] bg-[#111214]"
                            }`}
                            onPress={() => toggleDay(dayNumber)}
                          >
                            <ThemedText
                              type="small"
                              className={
                                selected ? "text-[#111318]" : "text-[#AAB1BF]"
                              }
                            >
                              {day}
                            </ThemedText>
                          </Pressable>
                        );
                      })
                    ) : (
                      <ThemedText type="small" themeColor="textSecondary">
                        Select at least two activities first.
                      </ThemedText>
                    )}
                  </View>
                </View>
              )}
            </View>
          </View>

          <View className="gap-3">
            <ThemedText type="subtitle" className="text-xl leading-7">
              Preview
            </ThemedText>
            <View className="flex-row items-center gap-3 rounded-[24px] border border-[#34423C] bg-[#191F1C] p-4">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-[#28232F]">
                <UsersRound
                  size={30}
                  color="#9B70F5"
                  fill="#9B70F5"
                  strokeWidth={2}
                />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <ThemedText
                  type="subtitle"
                  className="text-lg leading-6"
                  numberOfLines={1}
                >
                  {name.trim() || "Your Group"}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {memberIds.length}{" "}
                  {memberIds.length === 1 ? "activity" : "activities"}
                  <ThemedText> · </ThemedText>
                  <ThemedText
                    className={
                      status === "active" ? "text-[#68E39B]" : "text-[#AAB1BF]"
                    }
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </ThemedText>
                </ThemedText>
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  numberOfLines={1}
                >
                  {previewDays.length > 0
                    ? formatDays(previewDays)
                    : "Schedule appears when activities are selected"}
                </ThemedText>
              </View>
              <View className="flex-row items-center gap-1 rounded-full bg-[#28232F] px-2.5 py-1.5">
                <CalendarDays size={15} color="#C4A5FF" />
                <ThemedText type="small" className="text-[#C4A5FF]">
                  {scheduleMode === "automatic" ? "Auto" : "Custom"}
                </ThemedText>
              </View>
            </View>
          </View>

          <View className="gap-2 rounded-[24px] border border-[#2D3035] bg-[#191A1C] p-4">
            <ThemedText type="smallBold">Group status</ThemedText>
            {Platform.OS === "android" &&
            (widgetAdded || status === "active") ? (
              widgetPlaced ? (
                <View className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4">
                  <Check size={18} color="#68E39B" />
                  <ThemedText type="smallBold">
                    Already on home screen
                  </ThemedText>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                  onPress={() => void toggleWidget()}
                >
                  <Flame size={18} color={widgetAdded ? "#FFB36B" : "#F9A649"} />
                  <ThemedText type="smallBold">
                    {widgetAdded
                      ? "Waiting to be added · Try again"
                      : "Add to widget"}
                  </ThemedText>
                </Pressable>
              )
            ) : null}
            {status !== "archived" ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("archived")}
              >
                <Archive size={18} color="#AAB1BF" />
                <ThemedText type="smallBold">Archive group</ThemedText>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#111214] px-4"
                onPress={() => void setLifecycle("active")}
              >
                <RotateCcw size={18} color="#68E39B" />
                <ThemedText type="smallBold" className="text-[#68E39B]">
                  Restore group
                </ThemedText>
              </Pressable>
            )}
          </View>

          <View className="gap-2 rounded-[24px] border border-[#713A3A] bg-[#1F1718] p-4">
            <ThemedText type="smallBold" className="text-[#FF8A8A]">
              Danger zone
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-[#2A1B1D] px-4"
              onPress={confirmDeleteGroup}
            >
              <Trash size={18} color="#FF8A8A" />
              <ThemedText type="smallBold" className="text-[#FF8A8A]">
                Delete group permanently
              </ThemedText>
            </Pressable>
          </View>

          {error ? (
            <View className="rounded-2xl border border-[#713A3A] bg-[#281A1A] px-4 py-3">
              <ThemedText className="text-[#FF8A8A]">{error}</ThemedText>
            </View>
          ) : null}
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
