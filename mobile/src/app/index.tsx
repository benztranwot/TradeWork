import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { apiBaseUrl } from "@/api/client";
import { getReadiness, type HealthReport } from "@/api/health";

const slowAfterMs = 5_000;

function useIsSlow(active: boolean) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const timer = setTimeout(() => setIsSlow(true), slowAfterMs);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [active]);

  return isSlow;
}

function describe(health: UseQueryResult<HealthReport>, isSlow: boolean) {
  if (health.isFetching && isSlow) {
    return {
      text: "Waking up the server. This can take a minute…",
      color: "#d97706",
    };
  }
  if (health.isPending) {
    return { text: "API: checking…", color: "#6b7280" };
  }
  if (health.isError) {
    return {
      text: `API: unreachable (${health.error.message})`,
      color: "#dc2626",
    };
  }
  if (health.data.status === "Healthy") {
    return { text: "API: healthy", color: "#16a34a" };
  }
  return { text: "API: up, database unavailable", color: "#d97706" };
}

export default function HomeScreen() {
  const health = useQuery({
    queryKey: ["health", "ready"],
    queryFn: ({ signal }) => getReadiness(signal),
    retry: false,
  });

  const isSlow = useIsSlow(health.isFetching);
  const status = describe(health, isSlow);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TradeWork</Text>
      <Text style={styles.muted}>
        {apiBaseUrl || "EXPO_PUBLIC_API_URL not set"}
      </Text>

      <Text style={[styles.status, { color: status.color }]}>
        {status.text}
      </Text>

      {health.data &&
        Object.entries(health.data.checks).map(([name, check]) => (
          <Text key={name} style={styles.muted}>
            {name}: {check.status} ({check.durationMs} ms)
          </Text>
        ))}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        onPress={() => health.refetch()}
        disabled={health.isFetching}
      >
        <Text style={styles.buttonText}>
          {health.isFetching ? "Checking…" : "Check again"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  title: { fontSize: 28, fontWeight: "700" },
  muted: { color: "#6b7280" },
  status: { fontSize: 20, fontWeight: "600" },
  button: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: "#208AEF",
  },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
