import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { spacing, typography } from "@/ui/theme";

import { JobList } from "./JobList";
import { useJobFeed, useTrades } from "./queries";
import { TradePicker } from "./TradePicker";

export function JobFeed() {
  const [tradeId, setTradeId] = useState<number>();
  const jobs = useJobFeed(tradeId);
  const trades = useTrades();
  const showFilter =
    trades.isSuccess || (trades.isError && !jobs.isLoadingError);

  return (
    <JobList
      emptyText={
        tradeId === undefined
          ? "There are no open jobs right now."
          : "There are no open jobs for this trade right now."
      }
      header={
        <View style={styles.header}>
          <Text accessibilityRole="header" style={typography.title}>
            Open jobs
          </Text>
          {showFilter ? (
            <TradePicker includeAll onChange={setTradeId} value={tradeId} />
          ) : null}
        </View>
      }
      query={jobs}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
});
