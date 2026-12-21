import type {
  InfiniteData,
  UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { useState, type ReactElement } from "react";
import { FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Page } from "@/api/page";

import { Loading } from "./Loading";
import { LoadError } from "./LoadError";
import { pageWidth, spacing } from "./theme";
import { createThemedStyles } from "./ThemeContext";
import { useIsWide } from "./useIsWide";

type PagedListProps<T> = {
  query: UseInfiniteQueryResult<InfiniteData<Page<T>>>;
  header: ReactElement;
  emptyText: string;
  renderItem: (item: T) => ReactElement;
};

function uniqueById<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

export function PagedList<T extends { id: string }>({
  query,
  header,
  emptyText,
  renderItem,
}: PagedListProps<T>) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const columns = useIsWide() ? 2 : 1;
  const [isPulled, setIsPulled] = useState(false);
  const items = uniqueById(
    query.data?.pages.flatMap((page) => page.items) ?? [],
  );

  const refresh = async () => {
    setIsPulled(true);
    await query.refetch();
    setIsPulled(false);
  };

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetching && !query.isError) {
      void query.fetchNextPage();
    }
  };

  const retry = () => {
    void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch());
  };

  const renderFooter = () => {
    if (query.isPending || query.isFetchingNextPage) {
      return <Loading />;
    }
    if (query.isError) {
      return <LoadError error={query.error} onRetry={retry} />;
    }
    return items.length === 0 ? (
      <Text style={styles.empty}>{emptyText}</Text>
    ) : undefined;
  };

  return (
    <FlatList
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.sm },
      ]}
      data={items}
      key={columns}
      keyExtractor={(item) => item.id}
      ListFooterComponent={renderFooter()}
      ListHeaderComponent={<View style={styles.header}>{header}</View>}
      numColumns={columns}
      onEndReached={loadMore}
      onRefresh={() => void refresh()}
      refreshing={isPulled}
      renderItem={({ item }) => (
        <View style={[styles.item, { width: `${100 / columns}%` }]}>
          {renderItem(item)}
        </View>
      )}
      style={styles.list}
    />
  );
}

const useStyles = createThemedStyles(({ colors, typography }) => ({
  list: { backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    maxWidth: pageWidth,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    width: "100%",
  },
  header: { padding: spacing.sm },
  item: { padding: spacing.sm },
  empty: {
    ...typography.body,
    color: colors.muted,
    padding: spacing.lg,
    textAlign: "center",
  },
}));
