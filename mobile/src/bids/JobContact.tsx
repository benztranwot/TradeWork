import { Link } from "expo-router";
import { Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { useJobContact } from "@/jobs/queries";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";

export function JobContact({ jobId }: { jobId: string }) {
  const { typography } = useTheme();
  const styles = useStyles();
  const contact = useJobContact(jobId);

  if (contact.isPending) {
    return <Loading />;
  }
  if (contact.error instanceof ApiError && contact.error.status === 404) {
    return (
      <Text style={typography.small}>
        Contact details aren&apos;t shown on the shared demo accounts.
      </Text>
    );
  }
  if (contact.isError) {
    return (
      <LoadError error={contact.error} onRetry={() => void contact.refetch()} />
    );
  }

  const { name, email } = contact.data;

  return (
    <View>
      <Text style={typography.label}>{name}</Text>
      <Link
        href={`mailto:${encodeURIComponent(email).replaceAll("%40", "@")}`}
        selectable
        style={styles.email}
      >
        {email}
      </Link>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, typography }) => ({
  email: {
    ...typography.body,
    alignSelf: "flex-start",
    color: colors.primaryDark,
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
}));
