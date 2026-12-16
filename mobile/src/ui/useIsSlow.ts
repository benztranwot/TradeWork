import { useEffect, useState } from "react";

const slowAfterMs = 5_000;

export function useIsSlow(active: boolean) {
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
