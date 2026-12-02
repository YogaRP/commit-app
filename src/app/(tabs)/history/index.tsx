import { useEffect, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { getDatabase } from "@/db/client";
import type { DailyActivityRecord, DailyGroupRecord } from "@/db/types";
import { toLocalDateKey } from "@/utils/dates";

export default function HistoryScreen() {
  const [date, setDate] = useState(toLocalDateKey());
  const [activities, setActivities] = useState<DailyActivityRecord[]>([]);
  const [groups, setGroups] = useState<DailyGroupRecord[]>([]);

  useEffect(() => {
    getDatabase()
      .then(async (db) => {
        const activityRows = await db.getAllAsync<DailyActivityRecord>(
          "SELECT * FROM daily_activity_records WHERE commitment_date = ?",
          date,
        );
        const groupRows = await db.getAllAsync<DailyGroupRecord>(
          "SELECT * FROM daily_group_records WHERE evaluation_date = ?",
          date,
        );
        setActivities(activityRows);
        setGroups(groupRows);
      })
      .catch(() => {
        setActivities([]);
        setGroups([]);
      });
  }, [date]);

  return (
    <Screen>
      <ScrollView className="flex-1">
        <View className="gap-4 pb-8 pt-2">
        <ThemedText type="title" className="text-[32px] leading-10">
          History
        </ThemedText>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#AAB1BF"
          className="rounded-lg border border-[#343A46] bg-[#191C22] px-4 py-2 text-[#F4F6FB]"
        />
        {activities.length === 0 && groups.length === 0 ? (
          <EmptyState
            title="No history"
            message="Completed and missed commitments will appear for this date."
          />
        ) : (
          <View className="gap-2">
            {activities.map((activity) => (
              <View
                key={activity.id}
                className="rounded-lg border border-[#343A46] bg-[#191C22] p-4"
              >
                <ThemedText type="smallBold">{activity.activity_name_snapshot}</ThemedText>
                <ThemedText themeColor="textSecondary" type="small">
                  {activity.status}
                  {activity.completed_at ? ` · ${activity.completed_at}` : ""}
                </ThemedText>
              </View>
            ))}
            {groups.map((group) => (
              <View
                key={group.id}
                className="rounded-lg border border-[#343A46] bg-[#191C22] p-4"
              >
                <ThemedText type="smallBold">Together Streak</ThemedText>
                <ThemedText themeColor="textSecondary" type="small">
                  {group.status} · {group.completed_member_count}/{group.total_member_count}
                </ThemedText>
              </View>
            ))}
          </View>
        )}
        </View>
      </ScrollView>
    </Screen>
  );
}
