import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Colors, Spacing } from "@/constants/theme";

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: "#343A46",
    borderRadius: Spacing.two,
    backgroundColor: Colors.dark.backgroundElement,
    padding: Spacing.three,
  },
});
