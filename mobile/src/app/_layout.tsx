import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";

import { queryClient } from "@/api/queryClient";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import { colors } from "@/ui/theme";
import { TopBar } from "@/ui/TopBar";

function RootNavigator() {
  const { isRestoring, session } = useAuth();

  if (isRestoring) {
    return null;
  }

  return (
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
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Head>
        <title>TradeWork</title>
      </Head>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}
