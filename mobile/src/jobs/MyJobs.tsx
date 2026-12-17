import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { AccountBar } from "@/ui/AccountBar";
import { Button } from "@/ui/Button";
import { colors } from "@/ui/theme";

import { JobList } from "./JobList";
import { useMyJobs } from "./queries";

export function MyJobs() {
  const jobs = useMyJobs();

  return (
    <JobList
      emptyText="You haven't posted any jobs yet."
      header={
        <View style={styles.header}>
          <AccountBar />
          <Text accessibilityRole="header" style={styles.title}>
            My jobs
          </Text>
          <Button label="Post a job" onPress={() => router.push("/jobs/new")} />
        </View>
      }
      query={jobs}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
});
