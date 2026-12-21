import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/ui/Button";
import { PagedList } from "@/ui/PagedList";
import { ScreenHeader } from "@/ui/ScreenHeader";
import { spacing } from "@/ui/theme";
import { useTheme } from "@/ui/ThemeContext";
import { useRefetchOnReturn } from "@/ui/useRefetchOnReturn";

import { formatBidCount } from "./format";
import { JobCard } from "./JobCard";
import { JobStatus } from "./JobStatus";
import { useMyJobs } from "./queries";

export function MyJobs() {
  const { typography } = useTheme();
  const jobs = useMyJobs();
  useRefetchOnReturn(jobs.refetch);

  return (
    <PagedList
      emptyText="You haven't posted any jobs yet."
      header={
        <ScreenHeader title="My jobs">
          <Button label="Post a job" onPress={() => router.push("/jobs/new")} />
        </ScreenHeader>
      }
      query={jobs}
      renderItem={(job) => (
        <JobCard job={job}>
          <View style={styles.statusRow}>
            <JobStatus status={job.status} />
            {job.bidCount === undefined ? null : (
              <Text style={typography.label}>
                {formatBidCount(job.bidCount)}
              </Text>
            )}
          </View>
        </JobCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  statusRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
