import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { Form, type FormProps } from "./Form";
import { colors } from "./theme";

type FormScreenProps = FormProps & {
  title: string;
  footer: ReactNode;
};

export function FormScreen({ title, footer, ...formProps }: FormScreenProps) {
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Form {...formProps} />
      {formProps.isSubmitting ? null : footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface },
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
});
