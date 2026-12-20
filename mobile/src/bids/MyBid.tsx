import { Text } from "react-native";

import type { Bid } from "@/api/bids";
import type { JobDetails } from "@/api/jobs";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { Notice } from "@/ui/Notice";
import { typography } from "@/ui/theme";

import { BidCard } from "./BidCard";
import { BidForm } from "./BidForm";
import { useBids } from "./queries";

const statusTexts: Record<Bid["status"], string> = {
  Pending: "Waiting for the client",
  Accepted: "Won",
  Declined: "Not chosen",
};

const notices: Record<Bid["status"], { title: string; text: string }> = {
  Pending: {
    title: "Your bid is sent",
    text: "The client will compare the bids and pick one. Check back here for their answer.",
  },
  Accepted: {
    title: "You won this job",
    text: "The client accepted your bid.",
  },
  Declined: {
    title: "The client chose another bid",
    text: "Go back to the open jobs to find your next one.",
  },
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
      <>
        <Notice
          {...notices[bid.status]}
          tone={bid.status === "Accepted" ? "success" : "info"}
        />
        <BidCard bid={bid} status={statusTexts[bid.status]} title="Your bid" />
      </>
    );
  }

  return job.status === "Open" ? (
    <>
      <Text accessibilityRole="header" style={typography.heading}>
        Place a bid
      </Text>
      <BidForm jobId={job.id} />
    </>
  ) : null;
}
