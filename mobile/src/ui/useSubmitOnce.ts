import { useCallback, useRef } from "react";

export function useSubmitOnce(submit: () => Promise<void>) {
  const isPending = useRef(false);

  return useCallback(async () => {
    if (isPending.current) {
      return;
    }
    isPending.current = true;
    try {
      await submit();
    } finally {
      isPending.current = false;
    }
  }, [submit]);
}
