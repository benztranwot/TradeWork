import { Link, router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AccountMenu } from "./AccountMenu";
import { colors, minTouchSize, spacing } from "./theme";

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

export function TopBar({ showBack }: { showBack: boolean }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        {showBack ? (
          <Pressable
            accessibilityLabel="Back"
            accessibilityRole="button"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
        ) : null}
        <Link dismissTo href="/" style={styles.brand}>
          TradeWork
        </Link>
        <View style={styles.spacer} />
        <AccountMenu />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
  },
  back: {
    alignItems: "center",
    height: minTouchSize,
    justifyContent: "center",
    marginLeft: -spacing.sm,
    width: minTouchSize,
  },
  backIcon: { color: colors.primaryDark, fontSize: 24 },
  pressed: { opacity: 0.6 },
  brand: {
    color: colors.primaryDark,
    fontSize: 20,
    fontWeight: "800",
    paddingVertical: 10,
  },
  spacer: { flexGrow: 1 },
});
