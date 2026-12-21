import { ActivityIndicator, Text, View } from "react-native";

import { useIsSlow } from "./useIsSlow";
import { createThemedStyles, useTheme } from "./ThemeContext";

export function Loading() {
  const { colors } = useTheme();
  const styles = useStyles();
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

const useStyles = createThemedStyles(({ colors }) => ({
  container: { alignItems: "center", gap: 12, padding: 24 },
  text: { color: colors.muted, fontSize: 14, textAlign: "center" },
}));
