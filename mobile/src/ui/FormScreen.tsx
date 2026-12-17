import type { PropsWithChildren, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";

import { Button } from "./Button";
import { colors } from "./theme";
import { useIsSlow } from "./useIsSlow";

type FormScreenProps = PropsWithChildren<{
  title: string;
  submitLabel: string;
  isSubmitting: boolean;
  error?: string;
  footer: ReactNode;
  onSubmit: () => void;
}>;

export function FormScreen({
  title,
  submitLabel,
  isSubmitting,
  error,
  footer,
  onSubmit,
  children,
}: FormScreenProps) {
  const isSlow = useIsSlow(isSubmitting);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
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
        {isSubmitting ? null : footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  content: {
    alignSelf: "center",
    flexGrow: 1,
    gap: 16,
    justifyContent: "center",
    maxWidth: 420,
    padding: 24,
    width: "100%",
  },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  error: { color: colors.error, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 14, textAlign: "center" },
});
