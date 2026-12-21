import { QueryClientProvider } from "@tanstack/react-query";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
} from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";

import { queryClient } from "@/api/queryClient";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import { ThemeProvider, useTheme } from "@/ui/ThemeContext";
import { TopBar } from "@/ui/TopBar";

function RootNavigator() {
  const { isRestoring, session } = useAuth();
  const { colors, scheme } = useTheme();
  const baseTheme = scheme === "dark" ? DarkTheme : DefaultTheme;

  if (isRestoring) {
    return null;
  }

  return (
    <NavigationThemeProvider
      value={{
        ...baseTheme,
        colors: {
          ...baseTheme.colors,
          background: colors.background,
          border: colors.divider,
          card: colors.surface,
          primary: colors.primary,
          text: colors.text,
        },
      }}
    >
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          header: ({ route }) => <TopBar showBack={route.name !== "index"} />,
          title: "TradeWork",
        }}
      >
        <Stack.Protected guard={session !== null}>
          <Stack.Screen name="index" />
          <Stack.Screen name="jobs/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={session?.user.role === "Client"}>
          <Stack.Screen name="jobs/new" />
        </Stack.Protected>
        <Stack.Protected guard={session?.user.role === "Pro"}>
          <Stack.Screen name="bids" />
        </Stack.Protected>
        <Stack.Protected guard={session === null}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Head>
        <title>TradeWork</title>
      </Head>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
