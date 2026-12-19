import { useQuery } from "@tanstack/react-query";

import { getBids } from "@/api/bids";
import { useAccessToken } from "@/auth/AuthContext";
import { jobsKey } from "@/jobs/queries";

export function bidsKey(jobId: string) {
  return [...jobsKey, "bids", jobId];
}

export function useBids(jobId: string) {
  const accessToken = useAccessToken();

  return useQuery({
    queryKey: bidsKey(jobId),
    queryFn: ({ signal }) => getBids(accessToken, jobId, signal),
    enabled: accessToken !== "",
  });
}
