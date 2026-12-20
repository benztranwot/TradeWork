import { StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, typography } from "./theme";

type NoticeProps = {
  title: string;
  text: string;
  tone?: "info" | "success";
};

export function Notice({ title, text, tone = "info" }: NoticeProps) {
  return (
    <View
      role="status"
      style={[styles.notice, tone === "success" && styles.success]}
    >
      <Text style={typography.subheading}>{title}</Text>
      <Text style={typography.body}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    backgroundColor: colors.selected,
    borderRadius: radius.lg,
    gap: spacing.xs,
    padding: spacing.md,
  },
  success: { backgroundColor: colors.successSurface },
});
