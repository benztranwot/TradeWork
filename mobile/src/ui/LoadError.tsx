import { Text, View } from "react-native";

import { describeError } from "@/api/client";

import { Button } from "./Button";
import { createThemedStyles } from "./ThemeContext";

type LoadErrorProps = {
  error: unknown;
  onRetry: () => void;
};

export function LoadError({ error, onRetry }: LoadErrorProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Text accessibilityRole="alert" style={styles.text}>
        {describeError(error)}
      </Text>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  container: { alignItems: "center", gap: 12, padding: 24 },
  text: { color: colors.error, fontSize: 16, textAlign: "center" },
}));
