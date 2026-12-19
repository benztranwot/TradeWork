import { StyleSheet, Text } from "react-native";

import type { Bid } from "@/api/bids";
import type { JobDetails } from "@/api/jobs";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors } from "@/ui/theme";

import { BidCard } from "./BidCard";
import { BidForm } from "./BidForm";
import { useBids } from "./queries";

const statusTexts: Record<Bid["status"], string> = {
  Pending: "Waiting for the client to decide",
  Accepted: "The client accepted your bid",
  Declined: "The client chose another bid",
};

export function MyBid({ job }: { job: JobDetails }) {
  const bids = useBids(job.id);

  if (bids.isPending) {
    return <Loading />;
  }
  if (bids.isLoadingError) {
    return (
      <LoadError error={bids.error} onRetry={() => void bids.refetch()} />
    );
  }

  const bid = bids.data[0];
  if (bid) {
    return (
      <BidCard bid={bid} status={statusTexts[bid.status]} title="Your bid" />
    );
  }

  return job.status === "Open" ? (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Place a bid
      </Text>
      <BidForm jobId={job.id} />
    </>
  ) : null;
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 22, fontWeight: "700" },
});
