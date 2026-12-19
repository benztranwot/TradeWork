import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Bid } from "@/api/bids";
import { formatDate, formatDays, formatDollars } from "@/jobs/format";
import { colors } from "@/ui/theme";

type BidCardProps = PropsWithChildren<{
  bid: Bid;
  title: string;
  status: string;
}>;

export function BidCard({ bid, title, status, children }: BidCardProps) {
  return (
    <View style={[styles.card, bid.status === "Accepted" && styles.accepted]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>
        {formatDollars(bid.amount)} · {formatDays(bid.estimatedDays)} · Sent{" "}
        {formatDate(bid.createdAt)}
      </Text>
      <Text style={styles.message}>{bid.message}</Text>
      <Text style={styles.status}>{status}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  accepted: {
    backgroundColor: colors.selected,
    borderColor: colors.primary,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: "600" },
  text: { color: colors.muted, fontSize: 14 },
  message: { color: colors.text, fontSize: 16, lineHeight: 24 },
  status: { color: colors.text, fontSize: 14, fontWeight: "600" },
});
