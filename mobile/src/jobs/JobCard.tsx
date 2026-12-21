import type { PropsWithChildren } from "react";
import { Text } from "react-native";

import type { JobSummary } from "@/api/jobs";

import { formatBudget, formatDate } from "./format";
import { JobLinkCard } from "./JobLinkCard";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";

export function JobCard({
  job,
  children,
}: PropsWithChildren<{ job: JobSummary }>) {
  const { typography } = useTheme();
  const styles = useStyles();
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

const useStyles = createThemedStyles(({ typography }) => ({
  budget: { ...typography.body, fontWeight: "600" },
}));
