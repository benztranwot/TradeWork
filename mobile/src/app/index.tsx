import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { getMe } from "@/api/auth";
import { describeError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/ui/Button";
import { colors } from "@/ui/theme";
import { useIsSlow } from "@/ui/useIsSlow";

export default function HomeScreen() {
  const { session, signOut } = useAuth();
  const [signOutFailed, setSignOutFailed] = useState(false);
  const accessToken = session?.accessToken ?? "";

  const me = useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => getMe(accessToken, signal),
    enabled: session !== null,
  });
  const isSlow = useIsSlow(me.isFetching);

  if (!session) {
    return null;
  }

  const user = me.data ?? session.user;

  const handleSignOut = async () => {
    setSignOutFailed(false);
    try {
      await signOut();
    } catch {
      setSignOutFailed(true);
    }
  };

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Hi, {user.displayName}
      </Text>
      <Text style={styles.muted}>
        {user.role === "Client" ? "Client account" : "Pro account"}
      </Text>
      {isSlow ? (
        <Text style={styles.muted}>
          Waking up the server. This can take a minute…
        </Text>
      ) : null}
      {me.isError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {describeError(me.error)}
        </Text>
      ) : null}
      {signOutFailed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          Couldn't sign out. Please try again.
        </Text>
      ) : null}
      <Button label="Sign out" onPress={() => void handleSignOut()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: colors.surface,
    flex: 1,
    gap: 16,
    justifyContent: "center",
    padding: 24,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 16 },
  error: { color: colors.error, fontSize: 14 },
});
