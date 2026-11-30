import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";

import { Screen } from "@/components/ui/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import { getDatabase } from "@/db/client";
import type { DailyActivityRecord, DailyGroupRecord } from "@/db/types";
import { toLocalDateKey } from "@/utils/dates";

export default function HistoryScreen() {
  const [date, setDate] = useState(toLocalDateKey());
  const [activities, setActivities] = useState<DailyActivityRecord[]>([]);
  const [groups, setGroups] = useState<DailyGroupRecord[]>([]);

  useEffect(() => {
    getDatabase().then(async (db) => {
      const activityRows = await db.getAllAsync<DailyActivityRecord>(
        "SELECT * FROM daily_activity_records WHERE commitment_date = ?",
        date
      );
      const groupRows = await db.getAllAsync<DailyGroupRecord>(
        "SELECT * FROM daily_group_records WHERE evaluation_date = ?",
        date
      );
      setActivities(activityRows);
      setGroups(groupRows);
    }).catch(() => {
      setActivities([]);
      setGroups([]);
    });
  }, [date]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title" style={styles.title}>History</ThemedText>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={Colors.dark.textSecondary}
          style={styles.input}
        />
        {activities.length === 0 && groups.length === 0 ? (
          <EmptyState
            title="No history"
            message="Completed and missed commitments will appear for this date."
          />
        ) : (
          <>
            {activities.map((activity) => (
              <View key={activity.id} style={styles.card}>
                <ThemedText type="smallBold">{activity.activity_name_snapshot}</ThemedText>
                <ThemedText themeColor="textSecondary" type="small">
                  {activity.status}
                  {activity.completed_at ? ` · ${activity.completed_at}` : ""}
                </ThemedText>
              </View>
            ))}
            {groups.map((group) => (
              <View key={group.id} style={styles.card}>
                <ThemedText type="smallBold">Together Streak</ThemedText>
                <ThemedText themeColor="textSecondary" type="small">
                  {group.status} · {group.completed_member_count}/{group.total_member_count}
                </ThemedText>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, paddingVertical: Spacing.three },
  title: { fontSize: 32, lineHeight: 40 },
  input: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    color: Colors.dark.text,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  card: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
});
