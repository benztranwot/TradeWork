import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

export function useRefetchOnReturn(refetch: () => Promise<unknown>) {
  const isFirstVisit = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstVisit.current) {
        isFirstVisit.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );
}
