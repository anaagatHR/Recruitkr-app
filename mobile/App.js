import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { LanguageProvider } from "./src/state/i18n";
import { SessionProvider } from "./src/state/session";
import { ToastProvider } from "./src/state/toast";
import { ChatUnreadProvider } from "./src/screens/chat";
import RootNavigator from "./src/navigation";
import { installWebAlert } from "./src/lib/webAlert";
import { color } from "./src/ui/theme";

// react-native-web's Alert does nothing; use the browser's dialogs on web.
installWebAlert();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: color.bg, card: color.surface, text: color.text, border: color.border, primary: color.primary },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <ToastProvider>
          <SessionProvider>
            <ChatUnreadProvider>
              <NavigationContainer theme={navTheme} documentTitle={{ formatter: () => "RecruitKr" }}>
                <StatusBar style="dark" />
                <RootNavigator />
              </NavigationContainer>
            </ChatUnreadProvider>
          </SessionProvider>
        </ToastProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
