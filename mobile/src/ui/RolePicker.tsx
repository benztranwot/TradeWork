import type { ComponentRef } from "react";
import { Pressable, Text, View } from "react-native";

import type { Role } from "@/api/auth";

import { radius, spacing } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";
import { useRadioGroup } from "./useRadioGroup";

const options: { value: Role; label: string }[] = [
  { value: "Client", label: "I need work done" },
  { value: "Pro", label: "I'm a tradesperson" },
];

type RolePickerProps = {
  value: Role | undefined;
  onChange: (role: Role) => void;
  error?: string;
  focusRef?: (radio: ComponentRef<typeof View> | null) => void;
};

export function RolePicker({
  value,
  onChange,
  error,
  focusRef,
}: RolePickerProps) {
  const { typography } = useTheme();
  const styles = useStyles();
  const getRadioProps = useRadioGroup(
    options.map((option) => option.value),
    value,
    onChange,
    focusRef,
  );

  return (
    <View style={styles.container}>
      <Text style={typography.label}>What brings you here?</Text>
      <View
        accessibilityLabel="What brings you here?"
        accessibilityRole="radiogroup"
        style={styles.row}
      >
        {options.map((option, index) => (
          <Pressable
            {...getRadioProps(index)}
            key={option.value}
            style={[
              styles.option,
              option.value === value && styles.optionSelected,
            ]}
          >
            <Text style={styles.optionText}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, typography }) => ({
  container: { gap: 6 },
  row: { flexDirection: "row", gap: 12 },
  option: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    padding: spacing.sm,
    minHeight: 48,
  },
  optionSelected: {
    backgroundColor: colors.selected,
    borderColor: colors.primary,
  },
  optionText: { ...typography.label, textAlign: "center" },
  error: { ...typography.small, color: colors.error },
}));
