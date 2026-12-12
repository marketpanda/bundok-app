
import {
  Stack,
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "expo-router";

import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import QueryProvider from "@/providers/QueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <QueryProvider>
      <AuthProvider>
        <ThemeProvider
          value={
            colorScheme === "dark"
              ? DarkTheme
              : DefaultTheme
          }
        >
          <AnimatedSplashOverlay />

          <Stack>
            <Stack.Screen
              name="(tabs)"
              options={{
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="mountains/[id]"
              options={{
                title: "Mountain Details",
                headerShown: true,
              }}
            />
            <Stack.Screen
              name="climbs/[id]"
              options={{
                title: "Climb Details",
                headerShown: true
              }}
            />
          </Stack>
        </ThemeProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
