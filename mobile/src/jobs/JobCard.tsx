import { Link } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import type { JobSummary } from "@/api/jobs";
import { colors } from "@/ui/theme";

import { formatBudget, formatDate } from "./format";

export function JobCard({ job }: { job: JobSummary }) {
  return (
    <Link asChild href={{ pathname: "/jobs/[id]", params: { id: job.id } }}>
      <Pressable style={styles.card}>
        <Text style={styles.title}>{job.title}</Text>
        <Text style={styles.text}>
          {job.tradeName} · {formatBudget(job)} · {job.zip}
        </Text>
        <Text style={styles.text}>
          {job.status} · Posted {formatDate(job.createdAt)}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    padding: 16,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: "600" },
  text: { color: colors.muted, fontSize: 14 },
});
