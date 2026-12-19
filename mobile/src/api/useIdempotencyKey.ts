import { uuid } from "expo";
import { useCallback, useRef } from "react";

export function useIdempotencyKey() {
  const lastRequest = useRef({ body: "", key: "" });

  return useCallback((requestBody: unknown) => {
    const body = JSON.stringify(requestBody);
    if (lastRequest.current.body !== body) {
      lastRequest.current = { body, key: uuid.v4() };
    }
    return lastRequest.current.key;
  }, []);
}
