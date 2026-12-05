import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  Archive,
  CalendarDays,
  ChevronRight,
  Flame,
  Plus,
  UsersRound,
} from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { getDatabase } from "@/db/client";
import { listGroupRows } from "@/features/groups/group-service";

type GroupRow = Awaited<ReturnType<typeof listGroupRows>>[number] & {
  currentStreak: number;
  longestStreak: number;
};

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const groupColors = ["#9B70F5", "#68E39B", "#F28C55", "#7A9BFF"];

function formatDays(days: number[]) {
  if (days.length === 7) return "Every day";
  return days.map((day) => dayNames[day - 1]).join(", ");
}

function compareStreaks(a: GroupRow, b: GroupRow) {
  return b.currentStreak - a.currentStreak || b.longestStreak - a.longestStreak;
}

export default function GroupsScreen() {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [rows, db] = await Promise.all([listGroupRows(), getDatabase()]);
      const streaks = await db.getAllAsync<{
        group_id: string;
        current_streak: number | null;
        longest_streak: number | null;
      }>(
        `SELECT groups.id AS group_id,
                (SELECT current_streak_after
                 FROM daily_group_records
                 WHERE group_id = groups.id
                 ORDER BY evaluation_date DESC
                 LIMIT 1) AS current_streak,
                (SELECT MAX(longest_streak_after)
                 FROM daily_group_records
                 WHERE group_id = groups.id) AS longest_streak
         FROM together_groups AS groups`,
      );
      const streakByGroup = new Map(
        streaks.map((row) => [
          row.group_id,
          {
            currentStreak: row.current_streak ?? 0,
            longestStreak: row.longest_streak ?? 0,
          },
        ]),
      );

      setGroups(
        rows.map((row) => ({
          ...row,
          currentStreak: streakByGroup.get(row.id)?.currentStreak ?? 0,
          longestStreak: streakByGroup.get(row.id)?.longestStreak ?? 0,
        })),
      );
      setLoadError("");
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load groups.",
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const activeGroups = useMemo(
    () =>
      groups
        .filter((group) => group.config.status === "active")
        .sort(compareStreaks),
    [groups],
  );
  const featuredGroup = activeGroups[0] ?? null;
  const otherGroups = useMemo(
    () =>
      groups
        .filter((group) => group.id !== featuredGroup?.id)
        .sort((a, b) => {
          const statusOrder = (status: string) =>
            status === "active" ? 0 : status === "inactive" ? 1 : 2;
          return (
            statusOrder(a.config.status) - statusOrder(b.config.status) ||
            compareStreaks(a, b)
          );
        }),
    [featuredGroup?.id, groups],
  );

  const openGroup = (groupId: string) =>
    router.push({ pathname: "/groups/[id]", params: { id: groupId } });

  return (
    <Screen>
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 20, paddingTop: 8, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <ThemedText type="title" className="text-[32px] leading-10">
                Groups
              </ThemedText>
              <ThemedText
                type="default"
                themeColor="textSecondary"
                className="mt-1"
              >
                Grow together, stay consistent.
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create group"
              className="h-14 w-14 items-center justify-center rounded-full bg-[#1D1E21]"
              onPress={() => router.push("/groups/new")}
            >
              <Plus size={28} color="#F4F6FB" strokeWidth={2.5} />
            </Pressable>
          </View>

          {loadError ? (
            <View className="rounded-2xl border border-[#713A3A] bg-[#281A1A] px-4 py-3">
              <ThemedText className="text-[#FF8A8A]">{loadError}</ThemedText>
            </View>
          ) : null}

          {featuredGroup ? (
            <Pressable
              accessibilityRole="button"
              className="gap-5 rounded-[26px] border border-[#34423C] bg-[#191F1C] p-4"
              onPress={() => openGroup(featuredGroup.id)}
            >
              <View className="flex-row items-center gap-3">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-[#28232F]">
                  <UsersRound
                    size={31}
                    color={groupColors[0]}
                    fill={groupColors[0]}
                    strokeWidth={2.2}
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <ThemedText
                    type="subtitle"
                    className="leading-7"
                    numberOfLines={1}
                  >
                    {featuredGroup.config.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {featuredGroup.memberIds.length} members
                    <ThemedText> · </ThemedText>
                    <ThemedText className="text-[#68E39B]">Active</ThemedText>
                  </ThemedText>
                </View>
                <ChevronRight size={24} color="#AAB1BF" />
              </View>

              <View className="flex-row">
                <View className="flex-1 flex-row items-start gap-3 pr-3">
                  <Flame
                    size={27}
                    color={groupColors[0]}
                    fill={groupColors[0]}
                  />
                  <View className="flex-1 gap-1">
                    <ThemedText type="small" themeColor="textSecondary">
                      Together streak
                    </ThemedText>
                    <ThemedText type="subtitle" className="text-2xl leading-8">
                      {featuredGroup.currentStreak}{" "}
                      {featuredGroup.currentStreak === 1 ? "day" : "days"}
                    </ThemedText>
                    <ThemedText type="small" className="text-[#68E39B]">
                      Best: {featuredGroup.longestStreak}{" "}
                      {featuredGroup.longestStreak === 1 ? "day" : "days"}
                    </ThemedText>
                  </View>
                </View>
                <View className="mx-3 w-px bg-[#414743]" />
                <View className="flex-1 flex-row items-start gap-3 pl-1">
                  <CalendarDays size={24} color={groupColors[0]} />
                  <View className="flex-1 gap-1">
                    <ThemedText type="small" themeColor="textSecondary">
                      Evaluation days
                    </ThemedText>
                    <ThemedText type="smallBold" className="leading-6">
                      {formatDays(featuredGroup.days) || "Not scheduled"}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {featuredGroup.config.schedule_mode === "automatic"
                        ? "Automatic schedule"
                        : "Custom schedule"}
                    </ThemedText>
                  </View>
                </View>
              </View>
            </Pressable>
          ) : null}

          <View className="gap-3">
            {otherGroups.length > 0 ? (
              <View className="flex-row items-center justify-between px-1">
                <ThemedText type="subtitle" className="text-2xl leading-8">
                  {featuredGroup ? "Your Groups" : "Your Groups"}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {groups.length} {groups.length === 1 ? "group" : "groups"}
                </ThemedText>
              </View>
            ) : null}

            {groups.length === 0 && !loadError ? (
              <EmptyState
                title="No groups yet"
                message="Create a group to build a streak together."
              />
            ) : null}

            {otherGroups.map((group, index) => {
              const archived = group.config.status === "archived";
              const color =
                groupColors[
                  (index + (featuredGroup ? 1 : 0)) % groupColors.length
                ];
              return (
                <Pressable
                  key={group.id}
                  accessibilityRole="button"
                  className="min-h-[88px] flex-row items-center gap-3 rounded-[24px] border border-[#25282A] bg-[#191A1C] px-4 py-3"
                  onPress={() => openGroup(group.id)}
                >
                  <View
                    className="h-14 w-14 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: archived
                        ? "rgb(248 113 113)"
                        : `${color}30`,
                    }}
                  >
                    {archived ? (
                      <Archive size={25} color="#111318" />
                    ) : (
                      <UsersRound
                        size={27}
                        color={color}
                        fill={color}
                        strokeWidth={2}
                      />
                    )}
                  </View>
                  <View className="min-w-0 flex-1 gap-1">
                    <ThemedText
                      type="subtitle"
                      className="text-lg leading-6"
                      numberOfLines={1}
                    >
                      {group.config.name}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {group.memberIds.length} members
                      <ThemedText> · </ThemedText>
                      {group.config.status === "inactive"
                        ? "Paused"
                        : group.config.status === "archived"
                          ? "Archived"
                          : "Active"}
                    </ThemedText>
                  </View>
                  <View className="flex-row items-center gap-1">
                    {archived ? (
                      <Archive size={18} color="#AAB1BF" />
                    ) : (
                      <Flame size={19} color={color} fill={color} />
                    )}
                    <ThemedText type="smallBold" className="text-[#F4F6FB]">
                      {archived ? "—" : `${group.currentStreak}d`}
                    </ThemedText>
                  </View>
                  <ChevronRight size={22} color="#AAB1BF" />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          className="min-h-[58px] flex-row items-center justify-center gap-3 rounded-full bg-[#68E39B]"
          onPress={() => router.push("/groups/new")}
        >
          <UsersRound size={23} color="#111318" fill="#111318" />
          <ThemedText type="smallBold" className="text-lg text-[#111318]">
            Create Group
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}
