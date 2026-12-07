import React from "react";
import { View, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { color } from "../ui/theme";
import { LoginScreen, RegisterScreen, ResumeOnboardingScreen, WelcomeScreen } from "../screens/auth";
import { JobScreen, JobsScreen } from "../screens/jobs";
import { AppliedScreen, ApplicationScreen } from "../screens/applied";
import { ChatScreen, useChatUnread } from "../screens/chat";
import { EditProfileScreen, ProfileScreen } from "../screens/profile";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONS = {
  Jobs: ["briefcase", "briefcase-outline"],
  Applied: ["document-text", "document-text-outline"],
  Messages: ["chatbubbles", "chatbubbles-outline"],
  Profile: ["person-circle", "person-circle-outline"],
};

function Tabs() {
  const { t } = useT();
  const { unread } = useChatUnread();
  const insets = useSafeAreaInsets();
  const label = { Jobs: t("tab.jobs"), Applied: t("tab.applied"), Messages: t("tab.messages"), Profile: t("tab.profile") };
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: label[route.name],
        tabBarActiveTintColor: color.primary,
        tabBarInactiveTintColor: color.textMuted,
        tabBarStyle: { backgroundColor: color.surface, borderTopColor: color.border, height: 60 + insets.bottom, paddingBottom: 8 + insets.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarIcon: ({ focused, color: c }) => <Ionicons name={ICONS[route.name][focused ? 0 : 1]} size={24} color={c} />,
      })}
    >
      <Tab.Screen name="Jobs" component={JobsScreen} />
      <Tab.Screen name="Applied" component={AppliedScreen} />
      <Tab.Screen
        name="Messages"
        component={ChatScreen}
        options={{ tabBarBadge: unread > 0 ? unread : undefined, tabBarBadgeStyle: { backgroundColor: color.action, color: color.onPrimary } }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { status, isNewAccount } = useSession();

  if (status === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg }}>
        <ActivityIndicator size="large" color={color.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: "slide_from_right" }}>
      {status === "out" ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : isNewAccount ? (
        <Stack.Screen name="ResumeOnboarding" component={ResumeOnboardingScreen} />
      ) : (
        <>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="Job" component={JobScreen} />
          <Stack.Screen name="Application" component={ApplicationScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
