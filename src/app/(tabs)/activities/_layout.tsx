import { Stack } from "expo-router";

import { Colors } from "@/constants/theme";

export default function ActivitiesLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.dark.background },
        headerTintColor: Colors.dark.text,
        contentStyle: { backgroundColor: Colors.dark.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="new" options={{ title: "New Activity" }} />
      <Stack.Screen name="[id]" options={{ title: "Edit Activity" }} />
    </Stack>
  );
}
