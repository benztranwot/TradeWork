import { Link } from "expo-router";
import type { PropsWithChildren } from "react";
import { Pressable } from "react-native";

import { radius, spacing } from "@/ui/theme";
import { createThemedStyles } from "@/ui/ThemeContext";

export function JobLinkCard({
  jobId,
  children,
}: PropsWithChildren<{ jobId: string }>) {
  const styles = useStyles();
  return (
    <Link asChild href={{ pathname: "/jobs/[id]", params: { id: jobId } }}>
      <Pressable style={styles.card}>{children}</Pressable>
    </Link>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexGrow: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
}));
