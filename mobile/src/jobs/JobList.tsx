import type { ReactElement } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { JobSummary } from "@/api/jobs";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors, spacing, typography } from "@/ui/theme";
import { useIsWide } from "@/ui/useIsWide";

import { JobCard } from "./JobCard";
import type { useMyJobs } from "./queries";

type JobListProps = {
  query: ReturnType<typeof useMyJobs>;
  header: ReactElement;
  emptyText: string;
  showStatus?: boolean;
};

function uniqueJobs(jobs: JobSummary[]) {
  return [...new Map(jobs.map((job) => [job.id, job])).values()];
}

export function JobList({
  query,
  header,
  emptyText,
  showStatus = false,
}: JobListProps) {
  const insets = useSafeAreaInsets();
  const columns = useIsWide() ? 2 : 1;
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
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.sm },
      ]}
      data={jobs}
      key={columns}
      keyExtractor={(job) => job.id}
      ListFooterComponent={renderFooter()}
      ListHeaderComponent={<View style={styles.header}>{header}</View>}
      numColumns={columns}
      onEndReached={loadMore}
      onRefresh={() => void query.refetch()}
      refreshing={query.isRefetching}
      renderItem={({ item }) => (
        <View style={[styles.item, { width: `${100 / columns}%` }]}>
          <JobCard job={item} showStatus={showStatus} />
        </View>
      )}
      style={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    maxWidth: 1040,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    width: "100%",
  },
  header: { padding: spacing.sm },
  item: { padding: spacing.sm },
  empty: {
    ...typography.body,
    color: colors.muted,
    padding: spacing.lg,
    textAlign: "center",
  },
});
