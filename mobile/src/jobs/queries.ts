import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  getJob,
  getJobContact,
  getJobFeed,
  getMyJobs,
  getTrades,
} from "@/api/jobs";
import { useAccessToken } from "@/auth/AuthContext";

export const jobsKey = ["jobs"];

export function jobKey(id: string) {
  return [...jobsKey, "details", id];
}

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

export function useJobFeed(tradeId: number | undefined) {
  const accessToken = useAccessToken();

  return useInfiniteQuery({
    queryKey: [...jobsKey, "feed", tradeId ?? "all"],
    queryFn: ({ pageParam, signal }) =>
      getJobFeed(accessToken, tradeId, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: accessToken !== "",
  });
}

export function useJob(id: string) {
  const accessToken = useAccessToken();

  return useQuery({
    queryKey: jobKey(id),
    queryFn: ({ signal }) => getJob(accessToken, id, signal),
    enabled: accessToken !== "",
  });
}

export function useJobContact(jobId: string) {
  const accessToken = useAccessToken();

  return useQuery({
    queryKey: [...jobKey(jobId), "contact"],
    queryFn: ({ signal }) => getJobContact(accessToken, jobId, signal),
    enabled: accessToken !== "",
  });
}
