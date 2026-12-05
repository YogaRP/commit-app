import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Flame,
  UsersRound,
} from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { getDatabase } from "@/db/client";
import type { RecordStatus } from "@/db/types";
import { toLocalDateKey } from "@/utils/dates";

type HistoryRange = "7" | "30" | "all";

type ActivityHistoryRow = {
  id: string;
  activity_id: string;
  commitment_date: string;
  activity_name_snapshot: string;
  target_value_snapshot: number | null;
  target_unit_snapshot: string | null;
  status: RecordStatus;
  completed_at: string | null;
};

type GroupHistoryRow = {
  id: string;
  group_id: string;
  group_name: string | null;
  evaluation_date: string;
  status: RecordStatus;
  completed_member_count: number;
  total_member_count: number;
};

type HistoryEvent = {
  id: string;
  entityId: string;
  type: "activity" | "group";
  date: string;
  timestamp: string | null;
  title: string;
  detail: string;
  status: RecordStatus;
};

type ActivityBreakdown = {
  id: string;
  name: string;
  completed: number;
  closed: number;
  rate: number;
};

const ranges: { label: string; value: HistoryRange }[] = [
  { label: "7D", value: "7" },
  { label: "30D", value: "30" },
  { label: "All time", value: "all" },
];

const breakdownColors = ["#68E39B", "#9B70F5", "#F28C55", "#7A9BFF"];

function getDateDaysAgo(daysAgo: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return toLocalDateKey(date);
}

function formatShortDate(dateKey: string) {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function getDateLabel(dateKey: string) {
  const today = toLocalDateKey();
  if (dateKey === today) return "Today";
  if (dateKey === getDateDaysAgo(1)) return "Yesterday";
  return formatShortDate(dateKey);
}

function getActivityRate(completed: number, closed: number) {
  return closed === 0 ? 0 : Math.round((completed / closed) * 100);
}

function formatStreak(days: number) {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

export default function HistoryScreen() {
  const [range, setRange] = useState<HistoryRange>("30");
  const [activities, setActivities] = useState<ActivityHistoryRow[]>([]);
  const [groups, setGroups] = useState<GroupHistoryRow[]>([]);
  const [individualStreak, setIndividualStreak] = useState(0);
  const [togetherStreak, setTogetherStreak] = useState(0);
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const db = await getDatabase();
      const dateFilter = range === "all" ? "" : "WHERE commitment_date >= ?";
      const groupDateFilter =
        range === "all" ? "" : "WHERE record.evaluation_date >= ?";
      const activityQuery = `SELECT id, activity_id, commitment_date,
               activity_name_snapshot, target_value_snapshot,
               target_unit_snapshot, status, completed_at
         FROM daily_activity_records
         ${dateFilter}
         ORDER BY commitment_date DESC, created_at DESC`;
      const groupQuery = `SELECT record.id, record.group_id,
                config.name AS group_name, record.evaluation_date,
                record.status, record.completed_member_count,
                record.total_member_count
         FROM daily_group_records AS record
         LEFT JOIN group_config_versions AS config
           ON config.id = record.config_version_id
         ${groupDateFilter}
         ORDER BY record.evaluation_date DESC, record.created_at DESC`;
      const [activityRows, groupRows, individualStreakRow, togetherStreakRow] =
        await Promise.all([
          range === "all"
            ? db.getAllAsync<ActivityHistoryRow>(activityQuery)
            : db.getAllAsync<ActivityHistoryRow>(
                activityQuery,
                getDateDaysAgo(Number(range) - 1),
              ),
          range === "all"
            ? db.getAllAsync<GroupHistoryRow>(groupQuery)
            : db.getAllAsync<GroupHistoryRow>(
                groupQuery,
                getDateDaysAgo(Number(range) - 1),
              ),
          db.getFirstAsync<{ streak: number | null }>(
            `SELECT MAX(current_streak_after) AS streak
           FROM daily_activity_records AS record
           WHERE current_streak_after IS NOT NULL
             AND commitment_date = (
               SELECT MAX(latest.commitment_date)
               FROM daily_activity_records AS latest
               WHERE latest.activity_id = record.activity_id
                 AND latest.current_streak_after IS NOT NULL
             )
             AND EXISTS (
               SELECT 1
               FROM activity_config_versions AS config
               WHERE config.activity_id = record.activity_id
                 AND config.status = 'active'
                 AND config.effective_to IS NULL
             )`,
          ),
          db.getFirstAsync<{ streak: number | null }>(
            `SELECT MAX(current_streak_after) AS streak
           FROM daily_group_records AS record
           WHERE current_streak_after IS NOT NULL
             AND evaluation_date = (
               SELECT MAX(latest.evaluation_date)
               FROM daily_group_records AS latest
               WHERE latest.group_id = record.group_id
                 AND latest.current_streak_after IS NOT NULL
             )
             AND EXISTS (
               SELECT 1
               FROM group_config_versions AS config
               WHERE config.group_id = record.group_id
                 AND config.status = 'active'
                 AND config.effective_to IS NULL
             )`,
          ),
        ]);
      setActivities(activityRows);
      setGroups(groupRows);
      setIndividualStreak(individualStreakRow?.streak ?? 0);
      setTogetherStreak(togetherStreakRow?.streak ?? 0);
      setLoadError("");
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load history.",
      );
    }
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const events = useMemo<HistoryEvent[]>(() => {
    const activityEvents = activities.map((activity) => {
      const target =
        activity.target_value_snapshot == null
          ? ""
          : ` · ${activity.target_value_snapshot} ${activity.target_unit_snapshot ?? ""}`.trimEnd();
      return {
        id: `activity:${activity.id}`,
        entityId: activity.activity_id,
        type: "activity" as const,
        date: activity.commitment_date,
        timestamp: activity.completed_at,
        title: activity.activity_name_snapshot,
        detail: `${activity.status}${target}`,
        status: activity.status,
      };
    });
    const groupEvents = groups.map((group) => ({
      id: `group:${group.id}`,
      entityId: group.group_id,
      type: "group" as const,
      date: group.evaluation_date,
      timestamp: null,
      title: group.group_name ?? "Together Streak",
      detail: `${group.completed_member_count}/${group.total_member_count} activities completed`,
      status: group.status,
    }));
    return [...activityEvents, ...groupEvents].sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        new Date(b.timestamp ?? `${b.date}T12:00:00`).getTime() -
          new Date(a.timestamp ?? `${a.date}T12:00:00`).getTime(),
    );
  }, [activities, groups]);

  const closedActivityRecords = useMemo(
    () => activities.filter((activity) => activity.status !== "pending"),
    [activities],
  );
  const completedCount = closedActivityRecords.filter(
    (activity) => activity.status === "completed",
  ).length;
  const overallRate = getActivityRate(
    completedCount,
    closedActivityRecords.length,
  );

  const activityBreakdown = useMemo(() => {
    const breakdown = new Map<
      string,
      { name: string; completed: number; closed: number }
    >();
    for (const activity of activities) {
      if (activity.status === "pending") continue;
      const current = breakdown.get(activity.activity_id) ?? {
        name: activity.activity_name_snapshot,
        completed: 0,
        closed: 0,
      };
      current.closed += 1;
      if (activity.status === "completed") current.completed += 1;
      breakdown.set(activity.activity_id, current);
    }
    return Array.from(breakdown, ([id, value]) => ({
      id,
      ...value,
      rate: getActivityRate(value.completed, value.closed),
    })).sort((a, b) => b.rate - a.rate || b.closed - a.closed);
  }, [activities]);

  const chartDays = useMemo(() => {
    const count = range === "7" ? 7 : 30;
    const today = toLocalDateKey();
    const dailyTotals = new Map<
      string,
      { completed: number; closed: number }
    >();
    for (const activity of activities) {
      if (activity.status === "pending") continue;
      const total = dailyTotals.get(activity.commitment_date) ?? {
        completed: 0,
        closed: 0,
      };
      total.closed += 1;
      if (activity.status === "completed") total.completed += 1;
      dailyTotals.set(activity.commitment_date, total);
    }
    return Array.from({ length: count }, (_, index) => {
      const date = getDateDaysAgo(count - index - 1);
      const total = dailyTotals.get(date);
      return {
        date,
        rate: total ? getActivityRate(total.completed, total.closed) : null,
        isToday: date === today,
      };
    });
  }, [activities, range]);

  const showEmptyState = events.length === 0 && !loadError;

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ gap: 18, paddingTop: 8, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <ThemedText type="title" className="text-[32px] leading-10">
              History
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary">
              Your journey of consistency
            </ThemedText>
          </View>
          <View className="flex-row rounded-full border border-[#2D3035] bg-[#191A1C] p-1">
            {ranges.map((item) => {
              const selected = range === item.value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  className={`items-center justify-center rounded-full px-3 py-2 ${
                    selected ? "bg-[#292B2D]" : ""
                  }`}
                  onPress={() => setRange(item.value)}
                >
                  <ThemedText
                    type="smallBold"
                    className={selected ? "text-[#68E39B]" : "text-[#AAB1BF]"}
                  >
                    {item.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {loadError ? (
          <View className="rounded-2xl border border-[#713A3A] bg-[#281A1A] px-4 py-3">
            <ThemedText className="text-[#FF8A8A]">{loadError}</ThemedText>
          </View>
        ) : null}

        <View className="flex-row items-center rounded-[24px] border border-[#2D3035] bg-[#191A1C] py-4">
          <View className="flex-1 flex-row items-center justify-center gap-3 px-2">
            <Flame size={29} color="#F28C55" fill="#F28C55" />
            <View>
              <ThemedText type="subtitle" className="text-2xl leading-8">
                {formatStreak(individualStreak)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Current Streak
              </ThemedText>
            </View>
          </View>
          <View className="h-12 w-px bg-[#34363A]" />
          <View className="flex-1 flex-row items-center justify-center gap-3 px-2">
            <UsersRound
              size={28}
              color="#9B70F5"
              fill="#9B70F5"
              strokeWidth={2}
            />
            <View>
              <ThemedText type="subtitle" className="text-2xl leading-8">
                {formatStreak(togetherStreak)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Together Streak
              </ThemedText>
            </View>
          </View>
        </View>

        <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <ChartNoAxesColumn size={20} color="#68E39B" strokeWidth={2.5} />
              <ThemedText type="smallBold" className="text-lg">
                Completion Rate
              </ThemedText>
            </View>
            <ThemedText
              type="subtitle"
              className="text-2xl leading-8 text-[#68E39B]"
            >
              {overallRate}%
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Daily completion · {range === "7" ? "last 7 days" : "last 30 days"}
          </ThemedText>

          <View className="flex-row gap-3">
            <View className="h-[104px] justify-between py-0.5">
              <ThemedText type="small" themeColor="textSecondary">
                100%
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                50%
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                0%
              </ThemedText>
            </View>
            <View className="flex-1">
              <View className="h-[104px] flex-row items-end justify-between gap-1">
                {chartDays.map((day) => (
                  <View
                    key={day.date}
                    className="min-w-0 flex-1 items-center justify-end"
                  >
                    <View
                      className={`w-full rounded-t-[4px] ${
                        day.rate == null
                          ? "bg-[#303638]"
                          : day.isToday
                            ? "bg-[#F28C55]"
                            : "bg-[#68E39B]"
                      }`}
                      style={{
                        height: day.rate == null ? 8 : Math.max(8, day.rate),
                      }}
                    />
                  </View>
                ))}
              </View>
              <View className="mt-2 flex-row justify-between">
                <ThemedText type="small" themeColor="textSecondary">
                  {formatShortDate(chartDays[0].date)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatShortDate(
                    chartDays[Math.floor(chartDays.length / 2)].date,
                  )}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Today
                </ThemedText>
              </View>
            </View>
          </View>
        </View>

        {activityBreakdown.length > 0 ? (
          <View className="gap-3">
            <ThemedText type="subtitle" className="text-2xl leading-8">
              Activity Breakdown
            </ThemedText>
            <View className="gap-4 rounded-[26px] border border-[#2D3035] bg-[#191A1C] p-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <ThemedText type="small" themeColor="textSecondary">
                    Overall
                  </ThemedText>
                  <ThemedText type="subtitle" className="text-2xl leading-8">
                    {overallRate}%
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {completedCount} of {closedActivityRecords.length} completed
                </ThemedText>
              </View>
              <View className="gap-3">
                {activityBreakdown.slice(0, 4).map((activity, index) => (
                  <View key={activity.id} className="gap-2">
                    <View className="flex-row items-center gap-2">
                      <View
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            breakdownColors[index % breakdownColors.length],
                        }}
                      />
                      <ThemedText
                        type="small"
                        className="min-w-0 flex-1"
                        numberOfLines={1}
                      >
                        {activity.name}
                      </ThemedText>
                      <ThemedText type="smallBold">{activity.rate}%</ThemedText>
                    </View>
                    <View className="h-1.5 overflow-hidden rounded-full bg-[#303638]">
                      <View
                        className="h-full rounded-full"
                        style={{
                          width: `${activity.rate}%`,
                          backgroundColor:
                            breakdownColors[index % breakdownColors.length],
                        }}
                      />
                    </View>
                  </View>
                ))}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                Completion rate is based on completed and missed records.
              </ThemedText>
            </View>
          </View>
        ) : null}

        <View className="gap-3">
          <View className="flex-row items-center justify-between px-1">
            <ThemedText type="subtitle" className="text-2xl leading-8">
              Recent Activity
            </ThemedText>
            <ThemedText type="small" className="text-[#68E39B]">
              {range === "all" ? "All time" : `Last ${range} days`}
            </ThemedText>
          </View>

          {events.length === 0 ? (
            <EmptyState
              title={
                loadError
                  ? "History unavailable"
                  : showEmptyState
                    ? "No history yet"
                    : "No recent activity"
              }
              message={
                loadError
                  ? "History could not be loaded."
                  : showEmptyState
                    ? "Completed and missed commitments will appear here."
                    : "Try a longer time range to see more records."
              }
            />
          ) : (
            events.map((event) => {
              console.log(events);
              const completed = event.status === "completed";
              const pending = event.status === "pending";
              const eventColor = completed
                ? "#68E39B"
                : pending
                  ? "#AAB1BF"
                  : "#F28C55";
              const date = getDateLabel(event.date);
              const time =
                event.status === "completed" && event.timestamp
                  ? new Date(event.timestamp).toLocaleTimeString(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    })
                  : "";
              return (
                <Pressable
                  key={event.id}
                  accessibilityRole="button"
                  className="min-h-[76px] flex-row items-center gap-3 rounded-[22px] border border-[#25282A] bg-[#191A1C] px-4 py-3"
                  onPress={() =>
                    router.push(
                      event.type === "activity"
                        ? {
                            pathname: "/activities/[id]",
                            params: { id: event.entityId },
                          }
                        : {
                            pathname: "/groups/[id]",
                            params: { id: event.entityId },
                          },
                    )
                  }
                >
                  <View
                    className="h-10 w-10 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: completed
                        ? `${eventColor}30`
                        : "#242629",
                    }}
                  >
                    {event.type === "group" ? (
                      <UsersRound
                        size={19}
                        color={eventColor}
                        fill={completed ? eventColor : "none"}
                      />
                    ) : completed ? (
                      <Check size={20} color={eventColor} strokeWidth={3} />
                    ) : pending ? (
                      <Clock3 size={19} color={eventColor} />
                    ) : (
                      <Circle size={20} color={eventColor} strokeWidth={2.5} />
                    )}
                  </View>
                  <View className="min-w-0 flex-1 gap-1">
                    <ThemedText
                      type="smallBold"
                      className="text-base"
                      numberOfLines={1}
                    >
                      {event.title}
                    </ThemedText>
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      numberOfLines={1}
                    >
                      {event.detail}
                    </ThemedText>
                  </View>
                  <View className="items-end gap-1">
                    <ThemedText type="small" themeColor="textSecondary">
                      {date}
                    </ThemedText>
                    {time ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {time}
                      </ThemedText>
                    ) : null}
                  </View>
                  <ChevronRight size={19} color="#AAB1BF" />
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
