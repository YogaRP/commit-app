import "@/global.css";

import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { AppState, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { Colors } from "@/constants/theme";
import { getDatabase } from "@/db/client";
import {
  reconcileReminderSchedule,
  setReminderNotificationHandler,
} from "@/features/reminders/reminder-service";

SplashScreen.preventAutoHideAsync();
setReminderNotificationHandler();

export default function RootLayout() {
  useEffect(() => {
    getDatabase().catch((error) => {
      console.error("Could not initialize the database.", error);
    });

    const syncReminders = async () => {
      await reconcileReminderSchedule().catch((error) => {
        console.error("Could not refresh reminder notifications.", error);
      });
    };
    syncReminders();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") syncReminders();
    });
    let midnightTimer: ReturnType<typeof setTimeout>;
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 1, 0);
      return setTimeout(() => {
        syncReminders();
        midnightTimer = scheduleMidnightRefresh();
      }, nextMidnight.getTime() - now.getTime());
    };
    midnightTimer = scheduleMidnightRefresh();

    return () => {
      subscription.remove();
      clearTimeout(midnightTimer);
    };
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
