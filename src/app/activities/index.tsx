import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import { listActivities } from "@/features/activities/activity-service";
import type { Activity, ActivityConfigVersion } from "@/db/types";

type ActivityRow = Activity & {
  config: ActivityConfigVersion | null;
  days: number[];
};

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ActivitiesScreen() {
  const [activities, setActivities] = useState<ActivityRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      listActivities()
        .then(setActivities)
        .catch(() => setActivities([]));
    }, []),
  );

  const active = activities.filter((item) => item.config?.status === "active");
  const archived = activities.filter(
    (item) => item.config?.status === "archived",
  );
  const inactive = activities.filter(
    (item) => item.config?.status === "inactive",
  );

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Activities
        </ThemedText>
        <Pressable
          style={styles.addButton}
          onPress={() => router.push({ pathname: "/activities/new" })}
        >
          <ThemedText type="smallBold">
            Add
          </ThemedText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {activities.length === 0 ? (
          <EmptyState
            title="No activities"
            message="Create an activity to define its schedule and target."
          />
        ) : (
          <>
            {[
              ["Active", active],
              ["Inactive", inactive],
              ["Archived", archived],
            ].map(([label, items]) => {
              const rows = items as ActivityRow[];
              if (rows.length === 0) return null;
              return (
                <View key={String(label)} style={styles.section}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    {String(label)}
                  </ThemedText>
                  {rows.map((item) => (
                    <Pressable
                      key={item.id}
                      style={styles.card}
                      onPress={() =>
                        router.push({
                          pathname: "/activities/[id]",
                          params: { id: item.id },
                        })
                      }
                    >
                      <View style={styles.cardText}>
                        <ThemedText type="subtitle" style={styles.activityName}>
                          {item.config?.name ?? "Unnamed activity"}
                        </ThemedText>
                        {item.config?.target_value != null ? (
                          <ThemedText themeColor="textSecondary" type="small">
                            {item.config.target_value}{" "}
                            {item.config.target_unit ?? ""}
                          </ThemedText>
                        ) : null}
                        <ThemedText themeColor="textSecondary" type="small">
                          {item.days.map((day) => dayNames[day - 1]).join(", ")}
                        </ThemedText>
                      </View>
                    </Pressable>
                  ))}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Spacing.three,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
  },
  addButton: {
    backgroundColor: "#8DA2FB",
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  list: {
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  section: {
    gap: Spacing.two,
  },
  card: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  cardText: {
    gap: Spacing.half,
  },
  activityName: {
    fontSize: 20,
    lineHeight: 28,
  },
});
