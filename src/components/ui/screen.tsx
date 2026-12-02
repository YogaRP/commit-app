import { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView
      style={safeAreaStyle}
      edges={["top", "left", "right", "bottom"]}
    >
      <View className="flex-1 bg-[#111318] px-4 pb-4 pt-2">{children}</View>
    </SafeAreaView>
  );
}

const safeAreaStyle: ViewStyle = {
  flex: 1,
  backgroundColor: "#111318",
};
