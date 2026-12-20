import { Linking, StyleSheet, Text, View } from "react-native";

import { ApiError } from "@/api/client";
import { useJobContact } from "@/jobs/queries";
import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors, typography } from "@/ui/theme";

export function JobContact({ jobId }: { jobId: string }) {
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
      <Text
        accessibilityRole="link"
        onPress={() =>
          void Linking.openURL(
            `mailto:${encodeURIComponent(email).replace("%40", "@")}`,
          )
        }
        selectable
        style={styles.email}
      >
        {email}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  email: {
    ...typography.body,
    alignSelf: "flex-start",
    color: colors.primaryDark,
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
});
