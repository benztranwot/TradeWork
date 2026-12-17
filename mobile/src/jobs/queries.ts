import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { getJob, getMyJobs, getTrades } from "@/api/jobs";
import { useAccessToken } from "@/auth/AuthContext";

export const jobsKey = ["jobs"];

export function useTrades() {
  return useQuery({
    queryKey: ["trades"],
    queryFn: ({ signal }) => getTrades(signal),
    staleTime: Infinity,
  });
}

export function useMyJobs() {
  const accessToken = useAccessToken();

  return useInfiniteQuery({
    queryKey: [...jobsKey, "mine"],
    queryFn: ({ pageParam, signal }) =>
      getMyJobs(accessToken, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled: accessToken !== "",
  });
}

export function useJob(id: string) {
  const accessToken = useAccessToken();

  return useQuery({
    queryKey: [...jobsKey, "details", id],
    queryFn: ({ signal }) => getJob(accessToken, id, signal),
    enabled: accessToken !== "",
  });
}
