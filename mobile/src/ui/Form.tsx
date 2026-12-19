import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "./Button";
import { colors } from "./theme";
import { useIsSlow } from "./useIsSlow";

export type FormProps = PropsWithChildren<{
  submitLabel: string;
  isSubmitting: boolean;
  error?: string;
  onSubmit: () => void;
}>;

export function Form({
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  children,
}: FormProps) {
  const isSlow = useIsSlow(isSubmitting);

  return (
    <View style={styles.container}>
      {children}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Button
        disabled={isSubmitting}
        label={isSubmitting ? "Please wait…" : submitLabel}
        onPress={onSubmit}
      />
      {isSlow ? (
        <Text style={styles.muted}>
          Waking up the server. This can take a minute…
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  error: { color: colors.error, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 14, textAlign: "center" },
});
