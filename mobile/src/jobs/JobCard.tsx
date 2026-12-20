import type { PropsWithChildren } from "react";
import { StyleSheet, Text } from "react-native";

import type { JobSummary } from "@/api/jobs";
import { typography } from "@/ui/theme";

import { formatBudget, formatDate } from "./format";
import { JobLinkCard } from "./JobLinkCard";

export function JobCard({
  job,
  children,
}: PropsWithChildren<{ job: JobSummary }>) {
  return (
    <JobLinkCard jobId={job.id}>
      {children}
      <Text style={typography.subheading}>{job.title}</Text>
      <Text style={styles.budget}>{formatBudget(job)}</Text>
      <Text style={typography.small}>
        {job.tradeName} · {job.zip} · Posted {formatDate(job.createdAt)}
      </Text>
    </JobLinkCard>
  );
}

const styles = StyleSheet.create({
  budget: { ...typography.body, fontWeight: "600" },
});
