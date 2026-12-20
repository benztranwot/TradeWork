import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Form, type FormProps } from "./Form";
import { colors, radius, spacing, typography } from "./theme";

type FormScreenProps = FormProps & {
  title: string;
  footer: ReactNode;
  intro?: ReactNode;
};

export function FormScreen({
  title,
  footer,
  intro,
  ...formProps
}: FormScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        styles.content,
        {
          paddingBottom: insets.bottom + spacing.lg,
          paddingTop: (intro ? insets.top : 0) + spacing.lg,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      {intro}
      <View style={styles.card}>
        <Text accessibilityRole="header" style={typography.heading}>
          {title}
        </Text>
        <Form {...formProps} />
        {formProps.isSubmitting ? null : footer}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    flexGrow: 1,
    gap: spacing.lg,
    justifyContent: "center",
    maxWidth: 480,
    paddingHorizontal: spacing.md,
    width: "100%",
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
});
