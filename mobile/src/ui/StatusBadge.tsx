import { StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, typography } from "./theme";

const tones = {
  info: { backgroundColor: colors.selected, color: colors.primaryDark },
  success: { backgroundColor: colors.successSurface, color: colors.success },
  warning: { backgroundColor: colors.warningSurface, color: colors.warning },
  neutral: { backgroundColor: colors.background, color: colors.muted },
};

type StatusBadgeProps = {
  label: string;
  tone: keyof typeof tones;
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const { backgroundColor, color } = tones[tone];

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
