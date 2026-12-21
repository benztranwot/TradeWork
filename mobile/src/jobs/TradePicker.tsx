import type { ComponentRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Loading } from "@/ui/Loading";
import { LoadError } from "@/ui/LoadError";
import { minTouchSize, radius, spacing } from "@/ui/theme";
import { createThemedStyles, useTheme } from "@/ui/ThemeContext";
import { useIsWide } from "@/ui/useIsWide";
import { useRadioGroup } from "@/ui/useRadioGroup";

import { useTrades } from "./queries";

type TradePickerProps = {
  value: number | undefined;
  onChange: (tradeId: number | undefined) => void;
  error?: string;
  includeAll?: boolean;
  focusRef?: (radio: ComponentRef<typeof View> | null) => void;
};

export function TradePicker({
  value,
  onChange,
  error,
  includeAll = false,
  focusRef,
}: TradePickerProps) {
  const { typography } = useTheme();
  const styles = useStyles();
  const trades = useTrades();
  const isWide = useIsWide();
  const options = [
    ...(includeAll ? [{ id: undefined, name: "All trades" }] : []),
    ...(trades.data ?? []),
  ];
  const getRadioProps = useRadioGroup(
    options.map((trade) => trade.id),
    value,
    onChange,
    focusRef,
  );

  if (trades.isPending) {
    return <Loading />;
  }
  if (trades.isError) {
    return (
      <LoadError error={trades.error} onRetry={() => void trades.refetch()} />
    );
  }

  const chips = options.map((trade, index) => {
    const isSelected = trade.id === value;
    return (
      <Pressable
        {...getRadioProps(index)}
        key={trade.name}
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

const useStyles = createThemedStyles(({ colors, typography }) => ({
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
}));
