import { View } from "react-native";

import { ThemedText } from "@/components/themed-text";

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <View className="min-h-[180px] items-center justify-center p-6">
      <ThemedText type="subtitle">{title}</ThemedText>
      <ThemedText className="mt-2 text-center" themeColor="textSecondary">{message}</ThemedText>
    </View>
  );
}
