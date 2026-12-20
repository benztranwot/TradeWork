import { Pressable, StyleSheet, Text } from "react-native";

import { colors, radius, spacing } from "./theme";

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
};

export function Button({
  label,
  onPress,
  disabled = false,
  variant = "primary",
}: ButtonProps) {
  const isSecondary = variant === "secondary";

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isSecondary && styles.secondary,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.label, isSecondary && styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    outlineOffset: 2,
    paddingHorizontal: 20,
    paddingVertical: spacing.sm,
  },
  secondary: { backgroundColor: colors.surface },
  dimmed: { opacity: 0.6 },
  label: { color: colors.surface, fontSize: 16, fontWeight: "600" },
  secondaryLabel: { color: colors.primary },
});
