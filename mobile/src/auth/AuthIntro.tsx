import { StyleSheet, Text, View } from "react-native";

import { colors, spacing, typography } from "@/ui/theme";

export function AuthIntro() {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>TradeWork</Text>
      <Text style={styles.text}>
        Homeowners post jobs. Local tradespeople send bids. You pick the one you
        like.
      </Text>
      <Text style={styles.note}>
        This is a demo project. Please don&apos;t enter real personal details.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  brand: {
    color: colors.primaryDark,
    fontSize: 32,
    fontWeight: "800",
    textAlign: "center",
  },
  text: { ...typography.body, textAlign: "center" },
  note: { ...typography.small, textAlign: "center" },
});
