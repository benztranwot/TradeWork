import { Link, router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AccountMenu } from "./AccountMenu";
import { ColorSchemeToggle } from "./ColorSchemeToggle";
import { minTouchSize, pageWidth, spacing } from "./theme";
import { createThemedStyles } from "./ThemeContext";

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

export function TopBar({ showBack }: { showBack: boolean }) {
  const styles = useStyles();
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
        <ColorSchemeToggle />
        <AccountMenu />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  bar: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    alignSelf: "center",
    gap: spacing.sm,
    maxWidth: pageWidth,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    width: "100%",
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
}));
