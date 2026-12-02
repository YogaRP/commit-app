import { Tabs } from "expo-router";
import {
  ChartNoAxesColumn,
  House,
  List,
  UsersRound,
} from "lucide-react-native";
import { Platform } from "react-native";

const activeColor = "#68E39B";
const inactiveColor = "#AAB1BF";

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: Platform.OS === "android" ? 72 : 82,
          paddingTop: 7,
          paddingBottom: Platform.OS === "android" ? 6 : 20,
          backgroundColor: "#111318",
          borderTopColor: "#34363A",
        },
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: ({ color, size, focused }) => (
            <House size={size} color={color} fill={focused ? color : "none"} />
          ),
        }}
      />
      <Tabs.Screen
        name="activities"
        options={{
          title: "Activities",
          tabBarIcon: ({ color, size }) => (
            <List size={size} color={color} strokeWidth={3} />
          ),
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: "Groups",
          tabBarIcon: ({ color, size, focused }) => (
            <UsersRound
              size={size}
              color={color}
              fill={focused ? color : "none"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: ({ color, size }) => (
            <ChartNoAxesColumn size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
