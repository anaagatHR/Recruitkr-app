import React, { useEffect } from "react";
import { StatusBar } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, DefaultTheme, DarkTheme, useNavigationContainerRef } from "@react-navigation/native";
import { formatDocumentTitle, setMetaDescription } from "./src/navigation/screenMeta";
import { AuthProvider } from "./src/context/AuthContext";
import { LanguageProvider } from "./src/i18n/LanguageContext";
import { SavedJobsProvider } from "./src/context/SavedJobsContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { ToastProvider } from "./src/context/ToastContext";
import { NotificationsProvider } from "./src/context/NotificationsContext";
import { RecentlyViewedProvider } from "./src/context/RecentlyViewedContext";
import { JobAlertsProvider } from "./src/context/JobAlertsContext";
import { ensureNotifPermission } from "./src/services/localNotify";
import ErrorBoundary from "./src/components/ErrorBoundary";
import RootNavigator from "./src/navigation/RootNavigator";
import { installWebAlert } from "./src/utils/webAlert";

// react-native-web's Alert is a no-op, which silently breaks logout, delete
// confirmations and every success/error message on web. Install a browser-backed
// one before anything renders. No-op on native.
installWebAlert();

// Inner component so it can read the current theme via the hook.
function ThemedApp() {
  const { colors, isDark } = useTheme();
  const navRef = useNavigationContainerRef();

  // Ask for notification permission once at startup (best-effort).
  useEffect(() => { ensureNotifPermission(); }, []);

  // Keep the <meta name="description"> in step with the active route on web.
  // (React Navigation's documentTitle handles <title>, but not meta tags.)
  const syncMeta = () => setMetaDescription(navRef.getCurrentRoute()?.name);

  // Make React Navigation's container background match the theme
  // (prevents a white flash between screens in dark mode).
  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer
      ref={navRef}
      theme={navTheme}
      documentTitle={{ formatter: formatDocumentTitle }}
      onReady={syncMeta}
      onStateChange={syncMeta}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.surface}
      />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <LanguageProvider>
            <AuthProvider>
              <SavedJobsProvider>
                <RecentlyViewedProvider>
                  <JobAlertsProvider>
                    <NotificationsProvider>
                      <ThemedApp />
                    </NotificationsProvider>
                  </JobAlertsProvider>
                </RecentlyViewedProvider>
              </SavedJobsProvider>
            </AuthProvider>
          </LanguageProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}
