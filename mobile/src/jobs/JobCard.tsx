import { Link } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import type { JobSummary } from "@/api/jobs";
import { colors, radius, spacing, typography } from "@/ui/theme";

import { formatBudget, formatDate } from "./format";
import { JobStatus } from "./JobStatus";

type JobCardProps = {
  job: JobSummary;
  showStatus: boolean;
};

export function JobCard({ job, showStatus }: JobCardProps) {
  return (
    <Link asChild href={{ pathname: "/jobs/[id]", params: { id: job.id } }}>
      <Pressable style={styles.card}>
        {showStatus ? <JobStatus status={job.status} /> : null}
        <Text style={typography.subheading}>{job.title}</Text>
        <Text style={styles.budget}>{formatBudget(job)}</Text>
        <Text style={typography.small}>
          {job.tradeName} · {job.zip} · Posted {formatDate(job.createdAt)}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexGrow: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  budget: { ...typography.body, fontWeight: "600" },
});
