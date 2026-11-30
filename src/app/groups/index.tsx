import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";
import { listGroupRows } from "@/features/groups/group-service";

export default function GroupsScreen() {
  const [groups, setGroups] = useState<Awaited<ReturnType<typeof listGroupRows>>>([]);

  useFocusEffect(
    useCallback(() => {
      listGroupRows().then(setGroups).catch(() => setGroups([]));
    }, [])
  );

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>Groups</ThemedText>
        <Pressable
          style={styles.addButton}
          onPress={() => router.push({ pathname: "/groups/new" })}>
          <ThemedText type="smallBold">Add</ThemedText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {groups.length === 0 ? (
          <EmptyState
            title="No groups"
            message="Create a Together Streak group after adding activities."
          />
        ) : (
          groups.map((group) => (
            <Pressable
              key={group.id}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/groups/[id]",
                  params: { id: group.id },
                })
              }>
              <ThemedText type="subtitle" style={styles.groupName}>
                {group.config.name}
              </ThemedText>
              <ThemedText themeColor="textSecondary" type="small">
                {group.memberIds.length} members · {group.config.schedule_mode}
              </ThemedText>
            </Pressable>
          ))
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
  title: { fontSize: 32, lineHeight: 40 },
  addButton: {
    backgroundColor: "#8DA2FB",
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  list: { paddingVertical: Spacing.three, gap: Spacing.two },
  card: {
    borderWidth: 1,
    borderColor: "#343A46",
    backgroundColor: Colors.dark.backgroundElement,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  groupName: { fontSize: 20, lineHeight: 28 },
});
