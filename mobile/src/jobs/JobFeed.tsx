import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/ui/Button";
import { PagedList } from "@/ui/PagedList";
import { ScreenHeader } from "@/ui/ScreenHeader";
import { spacing } from "@/ui/theme";

import { JobCard } from "./JobCard";
import { useJobFeed, useTrades } from "./queries";
import { TradePicker } from "./TradePicker";

export function JobFeed() {
  const [tradeId, setTradeId] = useState<number>();
  const jobs = useJobFeed(tradeId);
  const trades = useTrades();
  const showFilter =
    trades.isSuccess || (trades.isError && !jobs.isLoadingError);

  return (
    <PagedList
      emptyText={
        tradeId === undefined
          ? "There are no open jobs right now."
          : "There are no open jobs for this trade right now."
      }
      header={
        <View style={styles.header}>
          <ScreenHeader title="Open jobs">
            <Button
              label="My bids"
              onPress={() => router.push("/bids")}
              variant="secondary"
            />
          </ScreenHeader>
          {showFilter ? (
            <TradePicker includeAll onChange={setTradeId} value={tradeId} />
          ) : null}
        </View>
      }
      query={jobs}
      renderItem={(job) => <JobCard job={job} />}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
});
