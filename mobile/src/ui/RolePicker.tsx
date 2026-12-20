import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Role } from "@/api/auth";

import { colors, radius, spacing, typography } from "./theme";

const options: { value: Role; label: string }[] = [
  { value: "Client", label: "I need work done" },
  { value: "Pro", label: "I'm a tradesperson" },
];

type RolePickerProps = {
  value: Role | undefined;
  onChange: (role: Role) => void;
  error?: string;
};

export function RolePicker({ value, onChange, error }: RolePickerProps) {
  return (
    <View style={styles.container}>
      <Text style={typography.label}>What brings you here?</Text>
      <View
        accessibilityLabel="What brings you here?"
        accessibilityRole="radiogroup"
        style={styles.row}
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable
              accessibilityRole="radio"
              aria-checked={isSelected}
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.option, isSelected && styles.optionSelected]}
            >
              <Text style={styles.optionText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
});
