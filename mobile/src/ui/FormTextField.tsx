import { useState } from "react";
import {
  useController,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { radius, spacing } from "./theme";
import { createThemedStyles, useTheme } from "./ThemeContext";

type FormTextFieldProps<T extends FieldValues> = TextInputProps & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  hint?: string;
};

export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  secureTextEntry = false,
  ...inputProps
}: FormTextFieldProps<T>) {
  const { typography } = useTheme();
  const styles = useStyles();
  const { field, fieldState } = useController({ control, name });
  const [isRevealed, setIsRevealed] = useState(false);
  const error = fieldState.error?.message;

  return (
    <View style={styles.container}>
      <Text style={typography.label}>{label}</Text>
      {hint ? <Text style={typography.small}>{hint}</Text> : null}
      <View>
        <TextInput
          {...inputProps}
          ref={field.ref}
          accessibilityHint={hint}
          accessibilityLabel={label}
          onBlur={field.onBlur}
          onChangeText={field.onChange}
          secureTextEntry={secureTextEntry && !isRevealed}
          style={[
            styles.input,
            inputProps.multiline && styles.inputMultiline,
            secureTextEntry && styles.inputWithToggle,
            error ? styles.inputInvalid : null,
          ]}
          value={field.value}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityLabel={isRevealed ? "Hide password" : "Show password"}
            accessibilityRole="button"
            onPress={() => setIsRevealed(!isRevealed)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>
              {isRevealed ? "Hide" : "Show"}
            </Text>
          </Pressable>
        ) : null}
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
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  inputMultiline: { minHeight: 120, textAlignVertical: "top" },
  inputWithToggle: { paddingRight: 72 },
  inputInvalid: { borderColor: colors.error },
  toggle: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    position: "absolute",
    right: 0,
    top: 0,
  },
  toggleText: { ...typography.label, color: colors.primaryDark },
  error: { ...typography.small, color: colors.error },
}));
