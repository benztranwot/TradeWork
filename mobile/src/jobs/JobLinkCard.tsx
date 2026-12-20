import { Link } from "expo-router";
import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet } from "react-native";

import { colors, radius, spacing } from "@/ui/theme";

export function JobLinkCard({
  jobId,
  children,
}: PropsWithChildren<{ jobId: string }>) {
  return (
    <Link asChild href={{ pathname: "/jobs/[id]", params: { id: jobId } }}>
      <Pressable style={styles.card}>{children}</Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexGrow: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
});
