import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";

import { colors } from "./theme";

export function AccountBar() {
  const { session, signOut } = useAuth();
  const [signOutFailed, setSignOutFailed] = useState(false);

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
      <View style={styles.row}>
        <Text numberOfLines={1} style={styles.name}>
          Hi, {session?.user.displayName}
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => void handleSignOut()}
        >
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
      </View>
      {signOutFailed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          Couldn't sign out. Please try again.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 16,
    justifyContent: "space-between",
  },
  name: { color: colors.muted, flexShrink: 1, fontSize: 16 },
  signOut: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  error: { color: colors.error, fontSize: 14 },
});
