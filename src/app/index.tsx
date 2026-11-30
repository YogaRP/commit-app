import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";

export default function HomeScreen() {
  return (
    <Screen>
      <SafeAreaView style={styles.safeArea}>
        <Pressable style={styles.header} onPress={() => router.push("/settings")}>
          <ThemedText type="title">Today</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Settings</ThemedText>
        </Pressable>
        <Card>
          <ThemedText themeColor="textSecondary">0 of 0 completed</ThemedText>
        </Card>
        <EmptyState
          title="No commitments yet"
          message="Add an activity to start today's checklist."
        />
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
});
