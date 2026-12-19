import { Link, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import { JobBids } from "@/bids/JobBids";
import { MyBid } from "@/bids/MyBid";
import { formatBudget, formatDate } from "@/jobs/format";
import { useJob } from "@/jobs/queries";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors } from "@/ui/theme";

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const job = useJob(id);

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      {job.isPending ? <Loading /> : null}
      {job.isError ? (
        <LoadError error={job.error} onRetry={() => void job.refetch()} />
      ) : null}
      {job.data ? (
        <>
          <Text accessibilityRole="header" style={styles.title}>
            {job.data.title}
          </Text>
          <Text style={styles.text}>
            {job.data.tradeName} · {formatBudget(job.data)} · {job.data.zip}
          </Text>
          <Text style={styles.text}>
            {job.data.status} · Posted {formatDate(job.data.createdAt)}
          </Text>
          <Text style={styles.description}>{job.data.description}</Text>
          {session?.user.role === "Client" ? (
            <JobBids job={job.data} />
          ) : (
            <MyBid job={job.data} />
          )}
        </>
      ) : null}
      <Link dismissTo href="/" style={styles.link}>
        Back to jobs
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface },
  content: {
    alignSelf: "center",
    gap: 16,
    maxWidth: 720,
    padding: 24,
    width: "100%",
  },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  text: { color: colors.muted, fontSize: 16 },
  description: { color: colors.text, fontSize: 16, lineHeight: 24 },
  link: { color: colors.primary, fontSize: 16 },
});
