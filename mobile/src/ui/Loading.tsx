import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { colors } from "./theme";
import { useIsSlow } from "./useIsSlow";

export function Loading() {
  const isSlow = useIsSlow(true);

  return (
    <View style={styles.container}>
      <ActivityIndicator accessibilityLabel="Loading" color={colors.primary} />
      {isSlow ? (
        <Text style={styles.text}>
          Waking up the server. This can take a minute…
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 12, padding: 24 },
  text: { color: colors.muted, fontSize: 14, textAlign: "center" },
});
