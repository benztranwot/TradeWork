import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import Head from "expo-router/head";

import { queryClient } from "@/api/queryClient";
import { AuthProvider, useAuth } from "@/auth/AuthContext";

function RootNavigator() {
  const { isRestoring, session } = useAuth();

  if (isRestoring) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerTransparent: false, title: "TradeWork" }}>
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="index" />
        <Stack.Screen name="jobs/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={session?.user.role === "Client"}>
        <Stack.Screen name="jobs/new" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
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
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}
