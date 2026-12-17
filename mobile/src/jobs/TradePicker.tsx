import { Pressable, StyleSheet, Text, View } from "react-native";

import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { colors } from "@/ui/theme";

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

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Trade</Text>
      <View
        accessibilityLabel="Trade"
        accessibilityRole="radiogroup"
        style={styles.options}
      >
        {options.map((trade) => {
          const isSelected = trade.id === value;
          return (
            <Pressable
              accessibilityRole="radio"
              aria-checked={isSelected}
              key={trade.name}
              onPress={() => onChange(trade.id)}
              style={[styles.option, isSelected && styles.optionSelected]}
            >
              <Text style={styles.optionText}>{trade.name}</Text>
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
  label: { color: colors.text, fontSize: 14, fontWeight: "600" },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: {
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  optionSelected: {
    backgroundColor: colors.selected,
    borderColor: colors.primary,
  },
  optionText: { color: colors.text, fontSize: 14 },
  error: { color: colors.error, fontSize: 14 },
});
