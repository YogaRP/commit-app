import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { ThemedText } from "@/components/themed-text";
import { Colors, Spacing } from "@/constants/theme";

export default function ErrorBoundary() {
  return (
    <View style={styles.container}>
      <ThemedText type="subtitle">Commit could not open this screen</ThemedText>
      <ThemedText style={styles.message} themeColor="textSecondary">
        Please return home and try again.
      </ThemedText>
      <Pressable style={styles.button} onPress={() => router.replace("/")}>
        <ThemedText>Return home</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.background,
    padding: Spacing.four,
  },
  message: {
    marginVertical: Spacing.three,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#8DA2FB",
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
