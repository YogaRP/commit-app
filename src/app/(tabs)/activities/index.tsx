import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  Activity as ActivityIcon,
  Archive,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  Circle,
  CirclePause,
  Flame,
  List,
  MoreVertical,
  Play,
  Plus,
  Search,
  Trash,
} from "lucide-react-native";
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  ToastAndroid,
  useWindowDimensions,
  View,
} from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { getDatabase } from "@/db/client";
import type { Activity, ActivityConfigVersion } from "@/db/types";
import {
  changeActivityStatus,
  deleteActivity,
  listActivities,
} from "@/features/activities/activity-service";
import { reconcileReminderSchedule } from "@/features/reminders/reminder-service";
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

type ActivityRow = Activity & {
  config: ActivityConfigVersion | null;
  days: number[];
  currentStreak: number;
};

type ActivityFilter = "all" | "active" | "archived";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const filters: { label: string; value: ActivityFilter }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Archived", value: "archived" },
];

function formatSchedule(days: number[]) {
  if (days.length === 7) return "Every day";
  return days.map((day) => dayNames[day - 1]).join(", ");
}

export default function ActivitiesScreen() {
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [search, setSearch] = useState("");
  const [menuActivityId, setMenuActivityId] = useState<string | null>(null);
  const [menuOpensUp, setMenuOpensUp] = useState(false);
  const menuBounds = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const menuRef = useRef<any>(null);
  const menuTriggerRefs = useRef(new Map<string, any>());
  const { height: windowHeight } = useWindowDimensions();
  const [widgetActivityIds, setWidgetActivityIds] = useState<Set<string>>(
    new Set(),
  );
  const [widgetSlotByActivity, setWidgetSlotByActivity] = useState<
    Map<string, number>
  >(new Map());
  const [placedWidgetSlots, setPlacedWidgetSlots] = useState<Set<number>>(
    new Set(),
  );
  const [error, setError] = useState("");

  const closeActivityMenu = () => {
    menuBounds.current = null;
    setMenuActivityId(null);
  };

  const refresh = useCallback(async () => {
    try {
      const placedSlots = await reconcileWidgetPlacements();
      const [rows, db, widgetSlots] = await Promise.all([
        listActivities(),
        getDatabase(),
        listWidgetSlots(),
      ]);
      const streakRows = await db.getAllAsync<{
        activity_id: string;
        current_streak_after: number | null;
      }>(
        `SELECT record.activity_id, record.current_streak_after
         FROM daily_activity_records AS record
         WHERE record.commitment_date = (
           SELECT MAX(latest.commitment_date)
           FROM daily_activity_records AS latest
           WHERE latest.activity_id = record.activity_id
         )`,
      );
      const streaks = new Map<string, number>(
        streakRows.map(
          (row) => [row.activity_id, row.current_streak_after ?? 0] as const,
        ),
      );
      setActivities(
        rows.map((row) => ({
          ...row,
          currentStreak: streaks.get(row.id) ?? 0,
        })),
      );
      setWidgetActivityIds(
        new Set(
          widgetSlots
            .filter((slot) => slot.target_type === "activity")
            .map((slot) => slot.target_id),
        ),
      );
      setWidgetSlotByActivity(
        new Map(
          widgetSlots
            .filter((slot) => slot.target_type === "activity")
            .map((slot) => [slot.target_id, slot.slot_index]),
        ),
      );
      setPlacedWidgetSlots(new Set(placedSlots));
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load activities.",
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const activeCount = activities.filter(
    (item) => item.config?.status === "active",
  ).length;
  const archivedCount = activities.filter(
    (item) => item.config?.status === "archived",
  ).length;
  const visibleActivities = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return activities.filter((item) => {
      const status = item.config?.status;
      const matchesFilter =
        filter === "all" ||
        (filter === "active" ? status === "active" : status === "archived");
      return (
        matchesFilter &&
        (query.length === 0 ||
          (item.config?.name ?? "").toLocaleLowerCase().includes(query))
      );
    });
  }, [activities, filter, search]);

  const archiveActivity = async (id: string) => {
    try {
      await changeActivityStatus(id, "archived");
      closeActivityMenu();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not archive activity.",
      );
      return;
    }
    await refresh();
    try {
      await reconcileReminderSchedule();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? `Activity archived, but reminders could not be refreshed: ${caught.message}`
          : "Activity archived, but reminders could not be refreshed.",
      );
    }
  };

  const toggleWidget = async (item: ActivityRow) => {
    const alreadyAdded = widgetActivityIds.has(item.id);
    setError("");
    try {
      const assignedSlot = widgetSlotByActivity.get(item.id);
      if (
        alreadyAdded &&
        assignedSlot !== undefined &&
        placedWidgetSlots.has(assignedSlot)
      ) {
        return;
      }

      const assignment = await addWidgetTarget("activity", item.id);
      const pinLayout = recommendedWidgetLayout(
        item.config?.name ?? "",
        "activity",
      );
      const pickerName = widgetPickerName(assignment.slotIndex, pinLayout);
      closeActivityMenu();
      if (assignment.isNewAssignment && assignment.slotWasPlaced) {
        ToastAndroid.show(
          `Empty home screen widget filled with ${item.config?.name ?? "this activity"}.`,
          ToastAndroid.SHORT,
        );
      } else if (
        !isPinSupported() ||
        !(await requestPin(assignment.slotIndex, pinLayout))
      ) {
        Alert.alert(
          "Add widget manually",
          `${pickerName} is assigned to ${item.config?.name ?? "this activity"}. Long-press your home screen, choose Widgets → Commit, then add ${pickerName}.`,
        );
      }
      closeActivityMenu();
      await refresh();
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

  const confirmDeleteActivity = (item: ActivityRow) => {
    const name = item.config?.name ?? "this activity";
    Alert.alert(
      "Delete activity?",
      `This permanently deletes "${name}" and its activity history, removes it from groups, and updates their history counts. Groups left with fewer than two activities will be archived.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              closeActivityMenu();
              setError("");
              try {
                await deleteActivity(item.id);
              } catch (caught) {
                await refresh();
                setError(
                  caught instanceof Error
                    ? caught.message
                    : "Could not delete activity.",
                );
                return;
              }
              await refresh();
              try {
                await reconcileReminderSchedule();
              } catch (caught) {
                setError(
                  caught instanceof Error
                    ? `Activity deleted, but reminders could not be refreshed: ${caught.message}`
                    : "Activity deleted, but reminders could not be refreshed.",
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
      <View
        className="flex-1 gap-4"
        onStartShouldSetResponderCapture={(event) => {
          if (menuActivityId === null || !menuBounds.current) return false;
          const { pageX, pageY } = event.nativeEvent;
          const { x, y, width, height } = menuBounds.current;
          const touchIsInsideMenu =
            pageX >= x &&
            pageX <= x + width &&
            pageY >= y &&
            pageY <= y + height;
          if (touchIsInsideMenu) return false;
          closeActivityMenu();
          return true;
        }}
      >
        <View className="flex-row items-center justify-between pt-2">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center">
              <Circle size={38} color="#F4F6FB" strokeWidth={2} />
              <Check
                size={23}
                color="#68E39B"
                strokeWidth={3}
                style={{ position: "absolute" }}
              />
            </View>
            <ThemedText type="title" className="text-[30px] leading-9">
              Activities
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add activity"
            className="h-12 w-12 items-center justify-center rounded-full bg-[#222326]"
            onPress={() => router.push("/activities/new")}
          >
            <Plus size={27} color="#F4F6FB" strokeWidth={2.5} />
          </Pressable>
        </View>

        <View className="flex-row items-center gap-1.5">
          {filters.map((item) => {
            const selected = filter === item.value;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className={`h-10 items-center justify-center rounded-full px-3 ${
                  selected ? "bg-[#68E39B]" : "bg-[#1D1E21]"
                }`}
                onPress={() => setFilter(item.value)}
              >
                <ThemedText
                  type="smallBold"
                  className={selected ? "text-[#111318]" : "text-[#AAB1BF]"}
                >
                  {item.label}
                </ThemedText>
              </Pressable>
            );
          })}
          <View className="h-7 w-px bg-[#34363A]" />
          <View className="h-10 min-w-0 flex-1 flex-row items-center gap-2 rounded-full bg-[#1D1E21] px-3">
            <Search size={20} color="#AAB1BF" />
            <TextInput
              accessibilityLabel="Search activities"
              value={search}
              onChangeText={setSearch}
              placeholder="Search..."
              placeholderTextColor="#858B96"
              className="min-w-0 flex-1 py-0 text-[15px] text-[#F4F6FB]"
              returnKeyType="search"
            />
          </View>
        </View>

        <View className="flex-row items-center rounded-[24px] border border-[#2D3035] bg-[#191A1C] py-4">
          <View className="flex-1 items-center gap-1">
            <View className="flex-row items-center gap-2">
              <ChartNoAxesColumn size={22} color="#68E39B" strokeWidth={3} />
              <ThemedText type="subtitle" className="text-2xl leading-7">
                {activities.length}
              </ThemedText>
            </View>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              className="text-center"
            >
              Total Activities
            </ThemedText>
          </View>
          <View className="h-12 w-px bg-[#34363A]" />
          <View className="flex-1 items-center gap-1">
            <View className="flex-row items-center gap-2">
              <Play size={21} color="#68E39B" fill="#68E39B" />
              <ThemedText type="subtitle" className="text-2xl leading-7">
                {activeCount}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Active
            </ThemedText>
          </View>
          <View className="h-12 w-px bg-[#34363A]" />
          <View className="flex-1 items-center gap-1">
            <View className="flex-row items-center gap-2">
              <Archive size={21} color="#AAB1BF" fill="#AAB1BF" />
              <ThemedText type="subtitle" className="text-2xl leading-7">
                {archivedCount}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Archived
            </ThemedText>
          </View>
        </View>

        {error ? (
          <ThemedText className="text-[#FF8A8A]">{error}</ThemedText>
        ) : null}

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 12, paddingBottom: 12 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {error &&
          activities.length === 0 ? null : visibleActivities.length === 0 ? (
            <EmptyState
              title={activities.length === 0 ? "No activities" : "No matches"}
              message={
                activities.length === 0
                  ? "Create an activity to define its schedule and target."
                  : "Try another filter or search term."
              }
            />
          ) : (
            visibleActivities.map((item: ActivityRow) => (
              <View
                key={item.id}
                className={`relative rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4 ${
                  menuActivityId === item.id ? "z-10" : ""
                }`}
              >
                <View className="flex-row items-center gap-4">
                  <View
                    className={`h-[58px] w-[58px] items-center justify-center rounded-[18px] ${item.config?.status === "archived" ? "bg-red-400" : item.config?.status === "inactive" ? "bg-[#F28C55]" : "bg-[#68E39B]"}`}
                  >
                    {item.config?.status === "archived" ? (
                      <Archive size={34} color="#111318" strokeWidth={2.5} />
                    ) : item.config?.status === "inactive" ? (
                      <CirclePause
                        size={34}
                        color="#111318"
                        strokeWidth={2.5}
                      />
                    ) : (
                      <ActivityIcon
                        size={34}
                        color="#111318"
                        strokeWidth={2.5}
                      />
                    )}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    className="min-w-0 flex-1 gap-1"
                    onPress={() =>
                      router.push({
                        pathname: "/activities/[id]",
                        params: { id: item.id },
                      })
                    }
                  >
                    <ThemedText
                      type="subtitle"
                      className="text-lg leading-6"
                      numberOfLines={1}
                    >
                      {item.config?.name ?? "Unnamed activity"}
                    </ThemedText>
                    <View className="flex-row items-center gap-2">
                      <CalendarDays size={16} color="#AAB1BF" />
                      <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        numberOfLines={1}
                      >
                        {formatSchedule(item.days)}
                      </ThemedText>
                    </View>
                    {item.currentStreak > 0 ? (
                      <View className="flex-row items-center gap-2">
                        <Flame size={18} color="#F28C28" fill="#F28C28" />
                        <ThemedText type="small">
                          <ThemedText className="text-[#F28C28]">
                            {item.currentStreak}
                          </ThemedText>
                          {" days streak"}
                        </ThemedText>
                      </View>
                    ) : item.config?.target_value != null ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {item.config.target_value}{" "}
                        {item.config.target_unit ?? ""}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`More options for ${item.config?.name ?? "activity"}`}
                    className="h-10 w-8 items-center justify-center"
                    ref={(node) => {
                      if (node) menuTriggerRefs.current.set(item.id, node);
                      else menuTriggerRefs.current.delete(item.id);
                    }}
                    onPress={() => {
                      menuBounds.current = null;
                      if (menuActivityId === item.id) {
                        closeActivityMenu();
                        return;
                      }
                      const trigger = menuTriggerRefs.current.get(item.id);
                      if (!trigger) {
                        setMenuOpensUp(false);
                        setMenuActivityId(item.id);
                        return;
                      }
                      trigger.measureInWindow(
                        (
                          _x: number,
                          y: number,
                          _width: number,
                          height: number,
                        ) => {
                          setMenuOpensUp(y + height + 200 > windowHeight - 16);
                          setMenuActivityId(item.id);
                        },
                      );
                    }}
                  >
                    <MoreVertical size={23} color="#AAB1BF" />
                  </Pressable>
                </View>
                {menuActivityId === item.id ? (
                  <View
                    ref={menuRef}
                    onLayout={() => {
                      menuRef.current?.measureInWindow(
                        (
                          x: number,
                          y: number,
                          width: number,
                          height: number,
                        ) => {
                          menuBounds.current = { x, y, width, height };
                        },
                      );
                    }}
                    className={`absolute right-0 z-20 min-w-[154px] rounded-2xl border border-[#34363A] bg-[#222326] p-2 ${
                      menuOpensUp ? "" : "top-12"
                    }`}
                    style={
                      menuOpensUp
                        ? { bottom: "100%", marginBottom: 8 }
                        : undefined
                    }
                  >
                    <Pressable
                      className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
                      onPress={() => {
                        closeActivityMenu();
                        router.push({
                          pathname: "/activities/[id]",
                          params: { id: item.id },
                        });
                      }}
                    >
                      <List size={18} color="#D8DCE5" />
                      <ThemedText type="small">Edit</ThemedText>
                    </Pressable>
                    {Platform.OS === "android" &&
                    (widgetActivityIds.has(item.id) ||
                      item.config?.status === "active") ? (
                      widgetActivityIds.has(item.id) &&
                      placedWidgetSlots.has(
                        widgetSlotByActivity.get(item.id) ?? -1,
                      ) ? (
                        <View className="flex-row items-center gap-3 rounded-xl px-3 py-2.5">
                          <Check size={18} color="#68E39B" />
                          <ThemedText type="small">
                            Already on home screen
                          </ThemedText>
                        </View>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
                          onPress={() => void toggleWidget(item)}
                        >
                          <Flame
                            size={18}
                            color={
                              widgetActivityIds.has(item.id)
                                ? "#FFB36B"
                                : "#D8DCE5"
                            }
                          />
                          <ThemedText type="small">
                            {widgetActivityIds.has(item.id)
                              ? "Waiting to be added · Try again"
                              : "Add to widget"}
                          </ThemedText>
                        </Pressable>
                      )
                    ) : null}
                    {item.config?.status !== "archived" ? (
                      <Pressable
                        className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
                        onPress={() => void archiveActivity(item.id)}
                      >
                        <Archive size={18} color="#D8DCE5" />
                        <ThemedText type="small">Archive</ThemedText>
                      </Pressable>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
                      onPress={() => confirmDeleteActivity(item)}
                    >
                      <Trash size={18} color="#FF8A8A" />
                      <ThemedText className="text-[#FF8A8A]">
                        Delete permanently
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          className="min-h-[58px] flex-row items-center justify-center gap-3 rounded-full bg-[#68E39B]"
          onPress={() => router.push("/activities/new")}
        >
          <Plus size={27} color="#111318" strokeWidth={2.5} />
          <ThemedText type="smallBold" className="text-lg text-[#111318]">
            Add Activity
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}
