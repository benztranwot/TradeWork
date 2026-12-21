import { Text } from "react-native";

import type { Bid } from "@/api/bids";
import type { JobDetails } from "@/api/jobs";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { Notice } from "@/ui/Notice";

import { BidCard } from "./BidCard";
import { JobContact } from "./JobContact";
import { BidForm } from "./BidForm";
import { useBids } from "./queries";
import { proStatusTexts } from "./status";
import { useTheme } from "@/ui/ThemeContext";

const notices: Record<Bid["status"], { title: string; text: string }> = {
  Pending: {
    title: "Your bid is sent",
    text: "The client will compare the bids and pick one. Check back here for their answer.",
  },
  Accepted: {
    title: "You won this job",
    text: "The client accepted your bid. Email them to arrange the work.",
  },
  Declined: {
    title: "The client chose another bid",
    text: "Look through the open jobs to find your next one.",
  },
};

export function MyBid({ job }: { job: JobDetails }) {
  const { typography } = useTheme();
  const bids = useBids(job.id);

  if (bids.isPending) {
    return <Loading />;
  }
  if (bids.isLoadingError) {
    return <LoadError error={bids.error} onRetry={() => void bids.refetch()} />;
  }

  const bid = bids.data[0];
  if (bid) {
    return (
      <>
        <Notice
          {...notices[bid.status]}
          tone={bid.status === "Accepted" ? "success" : "info"}
        >
          {bid.status === "Accepted" ? <JobContact jobId={job.id} /> : null}
        </Notice>
        <BidCard
          bid={bid}
          status={proStatusTexts[bid.status]}
          title="Your bid"
        />
      </>
    );
  }

  return job.status === "Open" ? (
    <>
      <Text accessibilityRole="header" style={typography.heading}>
        Place a bid
      </Text>
      <BidForm job={job} />
    </>
  ) : null;
}
