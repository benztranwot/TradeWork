import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";

import { Button } from "./Button";
import { colors, minTouchSize, radius, spacing, typography } from "./theme";

export function AccountMenu() {
  const { session, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [isOpen, setIsOpen] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  if (!session) {
    return null;
  }

  const { displayName, email, role } = session.user;

  const open = () => {
    setSignOutFailed(false);
    setIsOpen(true);
  };

  const close = () => setIsOpen(false);

  const handleSignOut = async () => {
    setSignOutFailed(false);
    try {
      await signOut();
    } catch {
      setSignOutFailed(true);
    }
  };

  return (
    <>
      <Pressable
        accessibilityLabel={`Hi, ${displayName}. Account menu`}
        accessibilityRole="button"
        aria-expanded={isOpen}
        onPress={open}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Text numberOfLines={1} style={styles.name}>
          Hi, {displayName}
        </Text>
        <Text style={styles.name}>▾</Text>
      </Pressable>
      <Modal
        animationType="fade"
        onRequestClose={close}
        transparent
        visible={isOpen}
      >
        <Pressable
          accessibilityLabel="Close menu"
          accessibilityRole="button"
          onPress={close}
          style={styles.backdrop}
        />
        <View style={[styles.menu, { top: insets.top + spacing.sm }]}>
          <Text style={typography.subheading}>{displayName}</Text>
          <Text style={typography.small}>{email}</Text>
          <Text style={typography.small}>
            {role === "Client" ? "Client account" : "Tradesperson account"}
          </Text>
          {signOutFailed ? (
            <Text accessibilityRole="alert" style={styles.error}>
              Couldn&apos;t sign out. Please try again.
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button label="Sign out" onPress={() => void handleSignOut()} />
            <Button label="Close" onPress={close} variant="secondary" />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 1,
    gap: spacing.xs,
    minHeight: minTouchSize,
    paddingHorizontal: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  name: { ...typography.label, color: colors.primaryDark, flexShrink: 1 },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(17, 24, 39, 0.4)",
  },
  menu: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    gap: spacing.xs,
    maxWidth: "90%",
    padding: spacing.md,
    position: "absolute",
    right: spacing.md,
    width: 280,
  },
  actions: { gap: spacing.sm, marginTop: spacing.md },
  error: { ...typography.small, color: colors.error },
});
