import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import {
  colors,
  minTouchSize,
  radius,
  spacing,
  typography,
} from "@/ui/theme";
import { useIsWide } from "@/ui/useIsWide";

import { useTrades } from "./queries";

type TradePickerProps = {
  value: number | undefined;
  onChange: (tradeId: number | undefined) => void;
  error?: string;
  includeAll?: boolean;
};

export function TradePicker({
  value,
  onChange,
  error,
  includeAll = false,
}: TradePickerProps) {
  const trades = useTrades();
  const isWide = useIsWide();

  if (trades.isPending) {
    return <Loading />;
  }
  if (trades.isError) {
    return (
      <LoadError error={trades.error} onRetry={() => void trades.refetch()} />
    );
  }

  const options = [
    ...(includeAll ? [{ id: undefined, name: "All trades" }] : []),
    ...trades.data,
  ];

  const chips = options.map((trade) => {
    const isSelected = trade.id === value;
    return (
      <Pressable
        accessibilityRole="radio"
        aria-checked={isSelected}
        key={trade.name}
        onPress={() => onChange(trade.id)}
        style={[styles.option, isSelected && styles.optionSelected]}
      >
        <Text
          style={[typography.small, isSelected && styles.optionTextSelected]}
        >
          {trade.name}
        </Text>
      </Pressable>
    );
  });

  return (
    <View style={styles.container}>
      <Text style={typography.label}>Trade</Text>
      {includeAll && !isWide ? (
        <ScrollView
          accessibilityLabel="Trade"
          accessibilityRole="radiogroup"
          contentContainerStyle={styles.scrollingOptions}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scroller}
        >
          {chips}
        </ScrollView>
      ) : (
        <View
          accessibilityLabel="Trade"
          accessibilityRole="radiogroup"
          style={styles.options}
        >
          {chips}
        </View>
      )}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  scroller: { marginHorizontal: -spacing.md },
  scrollingOptions: { gap: spacing.sm, paddingHorizontal: spacing.md },
  option: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: minTouchSize,
    paddingHorizontal: spacing.md,
  },
  optionSelected: {
    backgroundColor: colors.selected,
    borderColor: colors.primary,
  },
  optionTextSelected: { color: colors.primaryDark, fontWeight: "600" },
  error: { ...typography.small, color: colors.error },
});
