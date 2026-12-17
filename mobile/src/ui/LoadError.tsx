import { StyleSheet, Text, View } from "react-native";

import { describeError } from "@/api/client";

import { Button } from "./Button";
import { colors } from "./theme";

type LoadErrorProps = {
  error: unknown;
  onRetry: () => void;
};

export function LoadError({ error, onRetry }: LoadErrorProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="alert" style={styles.text}>
        {describeError(error)}
      </Text>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 12, padding: 24 },
  text: { color: colors.error, fontSize: 16, textAlign: "center" },
});
