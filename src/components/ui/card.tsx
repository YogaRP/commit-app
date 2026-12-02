import { ReactNode } from "react";
import { View } from "react-native";

export function Card({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-lg border border-[#343A46] bg-[#191C22] p-4">
      {children}
    </View>
  );
}
