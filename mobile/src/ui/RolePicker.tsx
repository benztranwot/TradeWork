import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Role } from "@/api/auth";

import { colors } from "./theme";

const options: { value: Role; label: string }[] = [
  { value: "Client", label: "I need work done" },
  { value: "Pro", label: "I'm a tradesperson" },
];

type RolePickerProps = {
  value: Role;
  onChange: (role: Role) => void;
};

export function RolePicker({ value, onChange }: RolePickerProps) {
  return (
    <View
      accessibilityLabel="Account type"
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
            <Text style={styles.label}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  option: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    padding: 14,
  },
  optionSelected: {
    backgroundColor: colors.selected,
    borderColor: colors.primary,
  },
  label: { color: colors.text, fontWeight: "600" },
});
