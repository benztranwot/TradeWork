import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";

import { Button } from "./Button";
import { minTouchSize, pageWidth, radius, spacing } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";

export function AccountMenu() {
  const { typography } = useTheme();
  const styles = useStyles();
  const { session, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const pageInset = Math.max(0, (width - pageWidth) / 2);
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
          tabIndex={-1}
        />
        <View
          style={[
            styles.menu,
            {
              maxHeight: height - insets.top - insets.bottom - spacing.md,
              right: pageInset + spacing.md,
              top: insets.top + spacing.sm,
            },
          ]}
        >
          <ScrollView contentContainerStyle={styles.menuContent}>
            <Text style={typography.subheading}>{displayName}</Text>
            <Text style={typography.small}>{email}</Text>
            <Text style={typography.small}>
              {role === "Client"
                ? "Account for posting jobs"
                : "Tradesperson account"}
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
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const useStyles = createThemedStyles(({ colors, typography }) => ({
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
    backgroundColor: colors.backdrop,
  },
  menu: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    maxWidth: "90%",
    position: "absolute",
    width: 280,
  },
  menuContent: { gap: spacing.xs, padding: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.md },
  error: { ...typography.small, color: colors.error },
}));
