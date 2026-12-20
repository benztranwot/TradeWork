import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import { spacing, typography } from "./theme";

export function ScreenHeader({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={typography.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
});
