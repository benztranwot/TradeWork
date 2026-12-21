import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";

import { acceptBid, type Bid } from "@/api/bids";
import { describeError } from "@/api/client";
import type { JobDetails } from "@/api/jobs";
import { queryClient } from "@/api/queryClient";
import { useAccessToken } from "@/auth/AuthContext";
import { formatDollars } from "@/jobs/format";
import { jobKey, jobsKey } from "@/jobs/queries";
import { Button } from "@/ui/Button";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { Notice } from "@/ui/Notice";
import { spacing } from "@/ui/theme";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";

import { BidCard } from "./BidCard";
import { JobContact } from "./JobContact";
import { bidsKey, useBids } from "./queries";

const statusTexts: Record<Bid["status"], string> = {
  Pending: "Waiting for your answer",
  Accepted: "Hired",
  Declined: "Not chosen",
};

export function JobBids({ job }: { job: JobDetails }) {
  const { typography } = useTheme();
  const styles = useStyles();
  const accessToken = useAccessToken();
  const bids = useBids(job.id);
  const [confirmingId, setConfirmingId] = useState<string>();
  const accept = useMutation({
    mutationFn: (bidId: string) => acceptBid(accessToken, job.id, bidId),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: jobsKey });
    },
  });

  if (bids.isPending) {
    return <Loading />;
  }
  if (bids.isLoadingError) {
    return <LoadError error={bids.error} onRetry={() => void bids.refetch()} />;
  }

  const choose = (bidId: string | undefined) => {
    accept.reset();
    setConfirmingId(bidId);
  };

  const confirm = (bidId: string) => {
    accept.mutate(bidId, {
      onSuccess: () => {
        queryClient.setQueryData<Bid[]>(bidsKey(job.id), (current) =>
          current?.map((bid) => ({
            ...bid,
            status: bid.id === bidId ? "Accepted" : "Declined",
          })),
        );
        queryClient.setQueryData<JobDetails>(
          jobKey(job.id),
          (current) => current && { ...current, status: "Awarded" },
        );
      },
    });
  };

  const acceptedBid = bids.data.find((bid) => bid.status === "Accepted");

  return (
    <>
      {acceptedBid ? (
        <Notice
          text="This job is now closed to new bids. Email them to arrange the work."
          title={`You hired ${acceptedBid.proName}`}
          tone="success"
        >
          <JobContact jobId={job.id} />
        </Notice>
      ) : null}
      {job.status === "Open" && bids.data.length === 0 ? (
        <Notice
          text="Tradespeople can see it now and send you bids. Check back here to compare them."
          title="Your job is posted"
        />
      ) : null}
      <Text accessibilityRole="header" style={typography.heading}>
        Bids ({bids.data.length})
      </Text>
      {bids.data.length === 0 ? (
        <Text style={styles.text}>No bids yet.</Text>
      ) : null}
      {bids.data.map((bid) => (
        <BidCard
          bid={bid}
          key={bid.id}
          status={statusTexts[bid.status]}
          title={bid.proName}
        >
          {job.status === "Open" && confirmingId !== bid.id ? (
            <Button
              disabled={accept.isPending}
              label="Accept bid"
              onPress={() => choose(bid.id)}
            />
          ) : null}
          {job.status === "Open" && confirmingId === bid.id ? (
            <View style={styles.confirmation}>
              <Text style={typography.body}>
                Accept {bid.proName}&apos;s bid for {formatDollars(bid.amount)}?
                Other bids will be declined, and you can&apos;t undo this.
              </Text>
              {accept.isError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {describeError(accept.error)}
                </Text>
              ) : null}
              <Button
                disabled={accept.isPending}
                label={accept.isPending ? "Please wait…" : "Yes, accept"}
                onPress={() => confirm(bid.id)}
              />
              <Button
                disabled={accept.isPending}
                label="Cancel"
                onPress={() => choose(undefined)}
                variant="secondary"
              />
            </View>
          ) : null}
        </BidCard>
      ))}
    </>
  );
}

const useStyles = createThemedStyles(({ colors, typography }) => ({
  text: { ...typography.body, color: colors.muted },
  confirmation: { gap: spacing.sm },
  error: { ...typography.small, color: colors.error },
}));
