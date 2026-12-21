import { Text } from "react-native";

import { formatDate, formatDays, formatDollars } from "@/jobs/format";
import { JobLinkCard } from "@/jobs/JobLinkCard";
import { PagedList } from "@/ui/PagedList";
import { ScreenHeader } from "@/ui/ScreenHeader";
import { StatusBadge } from "@/ui/StatusBadge";
import { useRefetchOnReturn } from "@/ui/useRefetchOnReturn";

import { useMyBids } from "./queries";
import { bidTones, proStatusTexts } from "./status";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";

export function MyBids() {
  const { typography } = useTheme();
  const styles = useStyles();
  const bids = useMyBids();
  useRefetchOnReturn(bids.refetch);

  return (
    <PagedList
      emptyText="You haven't sent any bids yet. Pick an open job to send your first one."
      header={<ScreenHeader title="My bids" />}
      query={bids}
      renderItem={(bid) => (
        <JobLinkCard jobId={bid.jobId}>
          <StatusBadge
            label={proStatusTexts[bid.status]}
            tone={bidTones[bid.status]}
          />
          <Text style={typography.subheading}>{bid.jobTitle}</Text>
          <Text style={styles.offer}>
            Your bid: {formatDollars(bid.amount)} · Takes{" "}
            {formatDays(bid.estimatedDays)}
          </Text>
          <Text style={typography.small}>
            {bid.tradeName} · {bid.zip} · Sent {formatDate(bid.createdAt)}
          </Text>
        </JobLinkCard>
      )}
    />
  );
}

const useStyles = createThemedStyles(({ typography }) => ({
  offer: { ...typography.body, fontWeight: "600" },
}));
