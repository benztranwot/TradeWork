import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import { JobBids } from "@/bids/JobBids";
import { MyBid } from "@/bids/MyBid";
import { formatBudget, formatDate } from "@/jobs/format";
import { JobStatus } from "@/jobs/JobStatus";
import { useJob } from "@/jobs/queries";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { pageWidth, radius, readingWidth, spacing } from "@/ui/theme";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";

export default function JobScreen() {
  const { typography } = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const job = useJob(id);

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.lg },
      ]}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      {job.isPending ? <Loading /> : null}
      {job.isError ? (
        <LoadError error={job.error} onRetry={() => void job.refetch()} />
      ) : null}
      {job.data ? (
        <>
          <View style={styles.card}>
            <JobStatus status={job.data.status} />
            <Text accessibilityRole="header" style={typography.title}>
              {job.data.title}
            </Text>
            <Text style={typography.subheading}>{formatBudget(job.data)}</Text>
            <Text style={typography.small}>
              {job.data.tradeName} · {job.data.zip} · Posted{" "}
              {formatDate(job.data.createdAt)}
            </Text>
            <Text style={[typography.body, styles.description]}>
              {job.data.description}
            </Text>
          </View>
          {session?.user.role === "Client" ? (
            <JobBids job={job.data} />
          ) : (
            <MyBid job={job.data} />
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  screen: { backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    gap: spacing.md,
    maxWidth: pageWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    width: "100%",
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  description: { maxWidth: readingWidth },
}));
