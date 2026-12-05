import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Circle,
  Flame,
  List,
  Plus,
  Settings,
  UsersRound,
} from "lucide-react-native";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { getDatabase } from "@/db/client";
import type { DailyActivityRecord } from "@/db/types";
import {
  completeActivity,
  getTodayCommitments,
  undoActivityCompletion,
} from "@/features/commitments/commitment-service";
import { reconcileReminderSchedule } from "@/features/reminders/reminder-service";
import { toLocalDateKey } from "@/utils/dates";

type StreakTotals = { current: number; longest: number };

const quickActions = [
  {
    label: "View\nHistory",
    icon: ChartNoAxesColumn,
    onPress: () => router.push("/history"),
  },
  {
    label: "Manage\nGroups",
    icon: UsersRound,
    onPress: () => router.push("/groups"),
  },
  {
    label: "Manage\nActivities",
    icon: List,
    onPress: () => router.push("/activities"),
  },
  {
    label: "Settings",
    icon: Settings,
    onPress: () => router.push("/settings"),
  },
];

function formatTime(timestamp: string | null) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      });
}

export default function HomeScreen() {
  const [commitments, setCommitments] = useState<DailyActivityRecord[]>([]);
  const [individualStreak, setIndividualStreak] = useState<StreakTotals>({
    current: 0,
    longest: 0,
  });
  const [groupStreak, setGroupStreak] = useState<StreakTotals>({
    current: 0,
    longest: 0,
  });
  const [groupCompletedToday, setGroupCompletedToday] = useState(false);
  const [recentActivity, setRecentActivity] =
    useState<DailyActivityRecord | null>(null);
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const todayKey = toLocalDateKey();
      const today = await getTodayCommitments(todayKey);
      const db = await getDatabase();
      const [individual, group, completedGroup, recent] = await Promise.all([
        db.getFirstAsync<StreakTotals>(
          `SELECT COALESCE(MAX(current_streak_after), 0) AS current,
                  COALESCE(MAX(longest_streak_after), 0) AS longest
           FROM daily_activity_records
           WHERE commitment_date = (
             SELECT MAX(commitment_date) FROM daily_activity_records
           )`,
        ),
        db.getFirstAsync<StreakTotals>(
          `SELECT COALESCE(MAX(current_streak_after), 0) AS current,
                  COALESCE(MAX(longest_streak_after), 0) AS longest
           FROM daily_group_records
           WHERE evaluation_date = (
             SELECT MAX(evaluation_date) FROM daily_group_records
           )`,
        ),
        db.getFirstAsync<{ completed: number }>(
          `SELECT COUNT(*) AS completed
           FROM daily_group_records
           WHERE evaluation_date = ? AND status = 'completed'`,
          todayKey,
        ),
        db.getFirstAsync<DailyActivityRecord>(
          `SELECT * FROM daily_activity_records
           WHERE status = 'completed'
           ORDER BY completed_at DESC
           LIMIT 1`,
        ),
      ]);
      setCommitments(today.filter((item) => item.config_status === "active"));
      setIndividualStreak(individual ?? { current: 0, longest: 0 });
      setGroupStreak(group ?? { current: 0, longest: 0 });
      setGroupCompletedToday((completedGroup?.completed ?? 0) > 0);
      setRecentActivity(recent ?? null);
      setLoadError("");
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not load today's dashboard.",
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const completedCount = commitments.filter(
    (item) => item.status === "completed",
  ).length;
  const progress =
    commitments.length === 0 ? 0 : completedCount / commitments.length;
  const todayLabel = new Date(
    `${toLocalDateKey()}T12:00:00`,
  ).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  const toggle = async (record: DailyActivityRecord) => {
    try {
      if (record.status === "completed") {
        await undoActivityCompletion(record.id);
      } else if (record.status === "pending") {
        await completeActivity(record.id);
      }
      await refresh();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not update today's activity.",
      );
      return;
    }
    try {
      await reconcileReminderSchedule();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? `Activity updated, but reminders could not be refreshed: ${error.message}`
          : "Activity updated, but reminders could not be refreshed.",
      );
    }
  };

  const openActivity = (record: DailyActivityRecord) => {
    router.push({
      pathname: "/activities/[id]",
      params: { id: record.activity_id },
    });
  };

  return (
    <Screen>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-5 pb-8 pt-2">
          <View className="flex-row items-center justify-between px-1">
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
                Commit
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              className="h-12 w-12 items-center justify-center rounded-full"
              onPress={() => router.push("/settings")}
            >
              <Settings size={27} color="#F4F6FB" strokeWidth={2.2} />
            </Pressable>
          </View>

          <View className="flex-row gap-3">
            <StreakCard
              icon={<Flame size={28} color="#F36F4E" fill="#F36F4E" />}
              label="Individual Streak"
              value={individualStreak.current}
              advanced={completedCount > 0}
            />
            <StreakCard
              icon={<UsersRound size={28} color="#9B7BFF" fill="#9B7BFF" />}
              label="Together Streak"
              value={groupStreak.current}
              advanced={groupCompletedToday}
            />
          </View>

          <View className="rounded-[28px] border border-[#2D3035] bg-[#1B1B1E] p-4">
            <View className="mb-4 flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-3">
                <CalendarDays size={25} color="#F4F6FB" />
                <ThemedText type="smallBold" className="text-lg">
                  Today, {todayLabel}
                </ThemedText>
              </View>
              <ThemedText themeColor="textSecondary" type="small">
                <ThemedText type="smallBold">
                  {completedCount} / {commitments.length}
                </ThemedText>{" "}
                completed
              </ThemedText>
            </View>

            <View className="mb-4 h-2.5 overflow-hidden rounded-full bg-[#34363A]">
              <View
                className="h-full rounded-full bg-[#68E39B]"
                style={{ width: `${progress * 100}%` }}
              />
            </View>

            {loadError ? (
              <ThemedText className="mb-3 text-[#FF8A8A]">
                {loadError}
              </ThemedText>
            ) : null}

            {commitments.length === 0 ? (
              <View className="items-center gap-2 py-5">
                <ThemedText type="smallBold">
                  Nothing scheduled today
                </ThemedText>
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  className="text-center"
                >
                  Add an activity to start your daily checklist.
                </ThemedText>
              </View>
            ) : (
              <View>
                {commitments.map((record, index) => {
                  const completed = record.status === "completed";
                  const target =
                    record.target_value_snapshot == null
                      ? ""
                      : `${record.target_value_snapshot} ${record.target_unit_snapshot ?? ""}`.trim();
                  return (
                    <View
                      key={record.id}
                      className={`min-h-[74px] flex-row items-center gap-3 py-2 ${
                        index < commitments.length - 1
                          ? "border-b border-[#2D3035]"
                          : ""
                      }`}
                    >
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: completed }}
                        accessibilityLabel={`Mark ${record.activity_name_snapshot} ${completed ? "incomplete" : "complete"}`}
                        className="h-12 w-12 items-center justify-center"
                        onPress={() => void toggle(record)}
                      >
                        {completed ? (
                          <View className="h-11 w-11 items-center justify-center rounded-full bg-[#68E39B]">
                            <Check size={26} color="#111318" strokeWidth={3} />
                          </View>
                        ) : (
                          <Circle size={44} color="#F4F6FB" strokeWidth={1.7} />
                        )}
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`View ${record.activity_name_snapshot}`}
                        className="min-h-12 flex-1 justify-center"
                        onPress={() => openActivity(record)}
                      >
                        <ThemedText
                          type="default"
                          className={
                            completed
                              ? "text-[#AAB1BF] line-through"
                              : "text-lg"
                          }
                        >
                          {record.activity_name_snapshot}
                        </ThemedText>
                        <ThemedText themeColor="textSecondary" type="small">
                          {target ||
                            (completed ? "Completed" : "Tap to complete")}
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`View ${record.activity_name_snapshot}`}
                        className="h-12 w-8 items-center justify-center"
                        onPress={() => openActivity(record)}
                      >
                        <ChevronRight size={25} color="#AAB1BF" />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              className="mt-4 min-h-[58px] flex-row items-center justify-center gap-3 rounded-2xl bg-[#68E39B]"
              onPress={() => router.push({ pathname: "/activities/new" })}
            >
              <Plus size={27} color="#111318" strokeWidth={2.5} />
              <ThemedText type="smallBold" className="text-lg text-[#111318]">
                Add Activity
              </ThemedText>
            </Pressable>
          </View>

          <View className="gap-3">
            <ThemedText type="title" className="text-[32px] leading-8">
              Quick Actions
            </ThemedText>
            <View className="flex-row gap-2">
              {quickActions.map(({ label, icon: Icon, onPress }) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={label.replace("\n", " ")}
                  className="min-h-[116px] flex-1 items-center justify-center gap-2 rounded-[22px] border border-[#2D3035] bg-[#1B1B1E] px-1 py-3"
                  onPress={onPress}
                >
                  <Icon
                    size={25}
                    color="#F4F6FB"
                    fill={Icon === UsersRound ? "#F4F6FB" : "none"}
                  />
                  <ThemedText
                    type="small"
                    className="text-center text-[13px] leading-[18px]"
                  >
                    {label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <ThemedText type="title" className="text-[32px] leading-8">
                Recent Activity
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                className="flex-row items-center gap-1 p-2"
                onPress={() => router.push("/history")}
              >
                <ThemedText themeColor="textSecondary" type="small">
                  See all
                </ThemedText>
                <ArrowRight size={17} color="#AAB1BF" />
              </Pressable>
            </View>
            {recentActivity ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-[82px] flex-row items-center gap-3 rounded-[22px] border border-[#2D3035] bg-[#1B1B1E] px-4 py-3"
                onPress={() => router.push("/history")}
              >
                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#68E39B]">
                  <Check size={27} color="#111318" strokeWidth={3} />
                </View>
                <View className="min-w-0 flex-1">
                  <ThemedText type="default" className="text-lg">
                    {recentActivity.activity_name_snapshot}
                  </ThemedText>
                  <ThemedText themeColor="textSecondary" type="small">
                    Completed
                    {formatTime(recentActivity.completed_at)
                      ? ` · ${formatTime(recentActivity.completed_at)}`
                      : ""}
                  </ThemedText>
                </View>
                {recentActivity.current_streak_after != null ? (
                  <View className="rounded-full bg-[#214D38] px-3 py-2">
                    <ThemedText type="smallBold" className="text-[#68E39B]">
                      {recentActivity.current_streak_after} day streak
                    </ThemedText>
                  </View>
                ) : null}
              </Pressable>
            ) : (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                className="px-1"
              >
                Completed activities will show up here.
              </ThemedText>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function StreakCard({
  icon,
  label,
  value,
  advanced,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  advanced: boolean;
}) {
  return (
    <View className="min-h-[122px] flex-1 justify-center rounded-[26px] border border-[#2D3035] bg-[#1B1B1E] p-3">
      <View className="mb-2 flex-row items-center gap-2">
        {icon}
        <ThemedText
          type="smallBold"
          themeColor="textSecondary"
          className="flex-1 text-[13px] leading-4"
          numberOfLines={2}
        >
          {label}
        </ThemedText>
      </View>
      <ThemedText type="title" className="text-[28px] leading-8">
        {value} days
      </ThemedText>
      <View className="mt-2 min-h-5 flex-row items-center gap-1">
        {advanced ? <ArrowUp size={17} color="#68E39B" /> : null}
        <ThemedText type="small" className="text-[#68E39B]">
          {advanced ? "+1 today" : "Start today"}
        </ThemedText>
      </View>
    </View>
  );
}
