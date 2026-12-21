import { StyleSheet, Text, View } from "react-native";

import { radius, spacing, type Colors } from "./theme";
import { useTheme } from "./ThemeContext";

const tones = {
  info: (colors: Colors) => ({
    backgroundColor: colors.selected,
    color: colors.primaryDark,
  }),
  success: (colors: Colors) => ({
    backgroundColor: colors.successSurface,
    color: colors.success,
  }),
  warning: (colors: Colors) => ({
    backgroundColor: colors.warningSurface,
    color: colors.warning,
  }),
  neutral: (colors: Colors) => ({
    backgroundColor: colors.background,
    color: colors.muted,
  }),
};

type StatusBadgeProps = {
  label: string;
  tone: keyof typeof tones;
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const { colors, typography } = useTheme();
  const { backgroundColor, color } = tones[tone](colors);

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[typography.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: spacing.xs,
  },
});
