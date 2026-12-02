import "@/global.css";

import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { View } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { Colors } from "@/constants/theme";
import { getDatabase } from "@/db/client";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    getDatabase().catch(() => undefined);
  }, []);

  return (
    <ThemeProvider
      value={{
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: Colors.dark.background,
          card: Colors.dark.backgroundElement,
          border: "#343A46",
          text: Colors.dark.text,
          primary: "#8DA2FB",
        },
      }}
    >
      <View style={{ flex: 1, backgroundColor: Colors.dark.background }}>
        <AnimatedSplashOverlay />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.dark.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </View>
    </ThemeProvider>
  );
}
