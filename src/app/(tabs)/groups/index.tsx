import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { listGroupRows } from "@/features/groups/group-service";

export default function GroupsScreen() {
  const [groups, setGroups] = useState<Awaited<ReturnType<typeof listGroupRows>>>([]);

  useFocusEffect(
    useCallback(() => {
      listGroupRows()
        .then(setGroups)
        .catch(() => setGroups([]));
    }, []),
  );

  return (
    <Screen>
      <View className="mb-2 flex-row items-center justify-between pt-2">
        <ThemedText type="title" className="text-[32px] leading-10">
          Groups
        </ThemedText>
        <Pressable
          className="min-h-12 min-w-[72px] items-center justify-center rounded-lg bg-[#8DA2FB] px-4"
          onPress={() => router.push({ pathname: "/groups/new" })}
        >
          <ThemedText type="smallBold" className="text-[#0D1020]">
            Add
          </ThemedText>
        </Pressable>
      </View>
      <ScrollView className="flex-1">
        <View className="gap-2 pb-8 pt-2">
        {groups.length === 0 ? (
          <EmptyState
            title="No groups"
            message="Create a Together Streak group after adding activities."
          />
        ) : (
          groups.map((group) => (
            <Pressable
              key={group.id}
              className="rounded-lg border border-[#343A46] bg-[#191C22] p-4"
              onPress={() =>
                router.push({
                  pathname: "/groups/[id]",
                  params: { id: group.id },
                })
              }
            >
              <ThemedText type="subtitle" className="text-xl leading-7">
                {group.config.name}
              </ThemedText>
              <ThemedText themeColor="textSecondary" type="small">
                {group.memberIds.length} members · {group.config.schedule_mode}
              </ThemedText>
            </Pressable>
          ))
        )}
        </View>
      </ScrollView>
    </Screen>
  );
}
