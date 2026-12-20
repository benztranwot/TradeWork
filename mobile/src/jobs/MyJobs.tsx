import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/ui/Button";
import { spacing, typography } from "@/ui/theme";

import { JobList } from "./JobList";
import { useMyJobs } from "./queries";

export function MyJobs() {
  const jobs = useMyJobs();

  return (
    <JobList
      emptyText="You haven't posted any jobs yet."
      header={
        <View style={styles.header}>
          <Text accessibilityRole="header" style={typography.title}>
            My jobs
          </Text>
          <Button label="Post a job" onPress={() => router.push("/jobs/new")} />
        </View>
      }
      query={jobs}
      showStatus
    />
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
});
