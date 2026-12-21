import type { PropsWithChildren } from "react";
import { Text, View } from "react-native";

import { radius, spacing } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";

type NoticeProps = PropsWithChildren<{
  title: string;
  text: string;
  tone?: "info" | "success";
}>;

export function Notice({ title, text, tone = "info", children }: NoticeProps) {
  const { typography } = useTheme();
  const styles = useStyles();
  return (
    <View
      role="status"
      style={[styles.notice, tone === "success" && styles.success]}
    >
      <Text style={typography.subheading}>{title}</Text>
      <Text style={typography.body}>{text}</Text>
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  notice: {
    backgroundColor: colors.selected,
    borderRadius: radius.lg,
    gap: spacing.xs,
    padding: spacing.md,
  },
  success: { backgroundColor: colors.successSurface },
}));
