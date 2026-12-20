import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Bid } from "@/api/bids";
import { formatDate, formatDays, formatDollars } from "@/jobs/format";
import { StatusBadge } from "@/ui/StatusBadge";
import { colors, radius, spacing, typography } from "@/ui/theme";

const tones = {
  Pending: "warning",
  Accepted: "success",
  Declined: "neutral",
} as const;

type BidCardProps = PropsWithChildren<{
  bid: Bid;
  title: string;
  status: string;
}>;

export function BidCard({ bid, title, status, children }: BidCardProps) {
  return (
    <View style={[styles.card, bid.status === "Accepted" && styles.accepted]}>
      <StatusBadge label={status} tone={tones[bid.status]} />
      <View style={styles.row}>
        <Text style={styles.title}>{title}</Text>
        <Text style={typography.heading}>{formatDollars(bid.amount)}</Text>
      </View>
      <Text style={typography.small}>
        {formatDays(bid.estimatedDays)} · Sent {formatDate(bid.createdAt)}
      </Text>
      <Text style={typography.body}>{bid.message}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  accepted: { borderColor: colors.success },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  title: { ...typography.subheading, flexShrink: 1 },
});
