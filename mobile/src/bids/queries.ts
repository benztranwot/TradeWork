import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { getBids, getMyBids } from "@/api/bids";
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

export function useMyBids() {
  const accessToken = useAccessToken();

  return useInfiniteQuery({
    queryKey: [...jobsKey, "my-bids"],
    queryFn: ({ pageParam, signal }) =>
      getMyBids(accessToken, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled: accessToken !== "",
  });
}
