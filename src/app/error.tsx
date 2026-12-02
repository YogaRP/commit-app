import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { ThemedText } from "@/components/themed-text";

export default function ErrorBoundary() {
  return (
    <View className="flex-1 items-center justify-center bg-[#111318] p-6">
      <ThemedText type="subtitle" className="text-center text-2xl leading-8">
        Commit could not open this screen
      </ThemedText>
      <ThemedText
        className="my-4 text-center"
        themeColor="textSecondary"
      >
        Please return home and try again.
      </ThemedText>
      <Pressable
        className="min-h-12 items-center justify-center rounded-lg bg-[#8DA2FB] px-4"
        onPress={() => router.replace("/")}
      >
        <ThemedText type="smallBold" className="text-[#0D1020]">
          Return home
        </ThemedText>
      </Pressable>
    </View>
  );
}
