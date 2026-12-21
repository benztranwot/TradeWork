import { Pressable, Text } from "react-native";

import { radius, spacing } from "./theme";
import { createThemedStyles } from "./ThemeContext";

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
  const styles = useStyles();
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

const useStyles = createThemedStyles(({ colors }) => ({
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
  label: { color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  secondaryLabel: { color: colors.primary },
}));
