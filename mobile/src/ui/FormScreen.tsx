import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ColorSchemeToggle } from "./ColorSchemeToggle";
import { Form, type FormProps } from "./Form";
import { radius, spacing } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";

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
  const { typography } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      {intro ? (
        <View style={[styles.corner, { top: insets.top + spacing.xs }]}>
          <ColorSchemeToggle />
        </View>
      ) : null}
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
        style={styles.scroller}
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
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  screen: { backgroundColor: colors.background, flex: 1 },
  scroller: { flex: 1 },
  corner: { position: "absolute", right: spacing.sm, zIndex: 1 },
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
}));
