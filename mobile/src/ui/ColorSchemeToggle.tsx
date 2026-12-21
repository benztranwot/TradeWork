import { SymbolView } from "expo-symbols";
import { Pressable, Text } from "react-native";

import { minTouchSize } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";

export function ColorSchemeToggle() {
  const { colors, scheme, toggleColorScheme } = useTheme();
  const styles = useStyles();
  const isDark = scheme === "dark";

  return (
    <Pressable
      accessibilityLabel={
        isDark ? "Switch to light mode" : "Switch to dark mode"
      }
      accessibilityRole="button"
      onPress={toggleColorScheme}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <SymbolView
        fallback={<Text style={styles.fallback}>{isDark ? "☀" : "☾"}</Text>}
        name={
          isDark
            ? { ios: "sun.max.fill", android: "light_mode", web: "light_mode" }
            : { ios: "moon.fill", android: "dark_mode", web: "dark_mode" }
        }
        size={22}
        tintColor={colors.primaryDark}
      />
    </Pressable>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  button: {
    alignItems: "center",
    height: minTouchSize,
    justifyContent: "center",
    width: minTouchSize,
  },
  pressed: { opacity: 0.6 },
  fallback: { color: colors.primaryDark, fontSize: 20 },
}));
