import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import {
  completeActivity,
  getTodayCommitments,
  undoActivityCompletion,
} from "@/features/commitments/commitment-service";
import type { DailyActivityRecord } from "@/db/types";
import { getDatabase } from "@/db/client";

export default function HomeScreen() {
  const [commitments, setCommitments] = useState<DailyActivityRecord[]>([]);
  const [individualStreak, setIndividualStreak] = useState({
    current: 0,
    longest: 0,
  });
  const [groupStreak, setGroupStreak] = useState({ current: 0, longest: 0 });

  const refresh = useCallback(() => {
    getTodayCommitments()
      .then(setCommitments)
      .catch(() => setCommitments([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    getDatabase()
      .then(async (db) => {
        const individual = await db.getFirstAsync<{
          current: number;
          longest: number;
        }>(
          `SELECT COALESCE(MAX(current_streak_after), 0) AS current,
                COALESCE(MAX(longest_streak_after), 0) AS longest
         FROM daily_activity_records
         WHERE commitment_date = (SELECT MAX(commitment_date) FROM daily_activity_records)`,
        );
        const group = await db.getFirstAsync<{
          current: number;
          longest: number;
        }>(
          `SELECT COALESCE(MAX(current_streak_after), 0) AS current,
                COALESCE(MAX(longest_streak_after), 0) AS longest
         FROM daily_group_records
         WHERE evaluation_date = (SELECT MAX(evaluation_date) FROM daily_group_records)`,
        );
        setIndividualStreak(individual ?? { current: 0, longest: 0 });
        setGroupStreak(group ?? { current: 0, longest: 0 });
      })
      .catch(() => undefined);
  }, [commitments]);

  const toggle = async (record: DailyActivityRecord) => {
    if (record.status === "completed") {
      await undoActivityCompletion(record.id);
    } else if (record.status === "pending") {
      await completeActivity(record.id);
    }
    refresh();
  };

  const completedCount = commitments.filter(
    (item) => item.status === "completed",
  ).length;

  return (
    <Screen>
      <SafeAreaView style={styles.safeArea}>
        <Pressable
          style={styles.header}
          onPress={() => router.push("/settings")}
        >
          <ThemedText type="title" style={styles.title}>
            Today
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Settings
          </ThemedText>
        </Pressable>
        <Card>
          <ThemedText themeColor="textSecondary">
            {completedCount} of {commitments.length} completed
          </ThemedText>
        </Card>
        <Card>
          <ThemedText type="smallBold">Individual streak</ThemedText>
          <ThemedText themeColor="textSecondary" type="small">
            Current {individualStreak.current} · Longest{" "}
            {individualStreak.longest}
          </ThemedText>
        </Card>
        <Card>
          <ThemedText type="smallBold">Together streak</ThemedText>
          <ThemedText themeColor="textSecondary" type="small">
            Current {groupStreak.current} · Longest {groupStreak.longest}
          </ThemedText>
        </Card>
        {commitments.length === 0 ? (
          <EmptyState
            title="No commitments yet"
            message="Add an activity to start today's checklist."
          />
        ) : (
          commitments.map((record) => (
            <Pressable
              key={record.id}
              style={[
                styles.checklistItem,
                record.status === "completed" && styles.checklistCompleted,
              ]}
              onPress={() => toggle(record)}
            >
              <ThemedText
                type="smallBold"
                style={record.status === "completed" && styles.completedText}
              >
                {record.activity_name_snapshot}
              </ThemedText>
              <ThemedText themeColor="textSecondary" type="small">
                {record.status === "completed"
                  ? "Completed"
                  : "Tap to complete"}
              </ThemedText>
            </Pressable>
          ))
        )}
        <Pressable
          style={styles.quickAdd}
          onPress={() => router.push({ pathname: "/activities/new" })}
        >
          <ThemedText type="smallBold">Quick Add Activity</ThemedText>
        </Pressable>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    gap: Spacing.three,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
  },
  checklistItem: {
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    backgroundColor: "#191C22",
    padding: Spacing.three,
  },
  checklistCompleted: {
    borderColor: "#74D99F",
  },
  completedText: {
    textDecorationLine: "line-through",
  },
  quickAdd: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
  },
});
