import type { ReactElement } from "react";
import { FlatList, StyleSheet, Text } from "react-native";

import type { JobSummary } from "@/api/jobs";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors } from "@/ui/theme";

import { JobCard } from "./JobCard";
import type { useMyJobs } from "./queries";

type JobListProps = {
  query: ReturnType<typeof useMyJobs>;
  header: ReactElement;
  emptyText: string;
};

function uniqueJobs(jobs: JobSummary[]) {
  return [...new Map(jobs.map((job) => [job.id, job])).values()];
}

export function JobList({ query, header, emptyText }: JobListProps) {
  const jobs = uniqueJobs(
    query.data?.pages.flatMap((page) => page.items) ?? [],
  );

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetching && !query.isError) {
      void query.fetchNextPage();
    }
  };

  const retry = () => {
    void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch());
  };

  const renderFooter = () => {
    if (query.isPending || query.isFetchingNextPage) {
      return <Loading />;
    }
    if (query.isError) {
      return <LoadError error={query.error} onRetry={retry} />;
    }
    return jobs.length === 0 ? (
      <Text style={styles.empty}>{emptyText}</Text>
    ) : undefined;
  };

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={jobs}
      keyExtractor={(job) => job.id}
      ListFooterComponent={renderFooter()}
      ListHeaderComponent={header}
      onEndReached={loadMore}
      onRefresh={() => void query.refetch()}
      refreshing={query.isRefetching}
      renderItem={({ item }) => <JobCard job={item} />}
      style={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.surface },
  content: {
    alignSelf: "center",
    gap: 12,
    maxWidth: 720,
    padding: 24,
    width: "100%",
  },
  empty: {
    color: colors.muted,
    fontSize: 16,
    padding: 24,
    textAlign: "center",
  },
});
