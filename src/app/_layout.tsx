import "@/global.css";

import { DarkTheme, router, Stack, ThemeProvider } from "expo-router";
import { AppState, Platform, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { Colors } from "@/constants/theme";
import { getDatabase } from "@/db/client";
import {
  reconcileReminderSchedule,
  setReminderNotificationHandler,
} from "@/features/reminders/reminder-service";
import {
  getWidgetSlotTarget,
  MAX_WIDGET_SLOTS,
  refreshWidgets,
  syncPlacedSlots,
} from "@/features/widgets/widget-service";
import { addWidgetInteractionListener } from "@/features/widgets/widget-bridge";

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
    const syncWidgets = async () => {
      await Promise.all([refreshWidgets(), Promise.resolve(syncPlacedSlots())]).catch(
        (error) => {
          console.error("Could not refresh home screen widgets.", error);
        },
      );
    };
    const sync = async () => {
      await syncReminders();
      await syncWidgets();
    };
    void sync();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void sync();
    });
    const widgetInteraction =
      Platform.OS === "android"
        ? addWidgetInteractionListener((event) => {
            const slotMatch = /^StreakSlot(\d+)(?:Wide)?$/.exec(event.source);
            const slotIndex = Number(slotMatch?.[1]);
            if (
              !slotMatch ||
              !Number.isInteger(slotIndex) ||
              slotIndex < 1 ||
              slotIndex > MAX_WIDGET_SLOTS
            ) {
              return;
            }

            void getWidgetSlotTarget(slotIndex)
              .then((target) => {
                if (!target) {
                  router.push("/settings");
                } else if (target.target_type === "activity") {
                  router.push({
                    pathname: "/activities/[id]",
                    params: { id: target.target_id },
                  });
                } else {
                  router.push({
                    pathname: "/groups/[id]",
                    params: { id: target.target_id },
                  });
                }
              })
              .catch((error) => {
                console.error("Could not open the widget target.", error);
              });
          })
        : null;
    let midnightTimer: ReturnType<typeof setTimeout>;
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 1, 0);
      return setTimeout(() => {
        void sync();
        midnightTimer = scheduleMidnightRefresh();
      }, nextMidnight.getTime() - now.getTime());
    };
    midnightTimer = scheduleMidnightRefresh();

    return () => {
      subscription.remove();
      widgetInteraction?.remove();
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
