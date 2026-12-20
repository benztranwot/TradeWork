import { uuid } from "expo";
import { useCallback, useRef } from "react";

import { readSentRequest, saveSentRequest } from "@/ui/drafts";

export function useIdempotencyKey(draftKey: string) {
  const lastRequest = useRef(
    readSentRequest(draftKey) ?? { body: "", key: "" },
  );

  return useCallback(
    (requestBody: unknown) => {
      const body = JSON.stringify(requestBody);
      if (lastRequest.current.body !== body) {
        lastRequest.current = { body, key: uuid.v4() };
        saveSentRequest(draftKey, lastRequest.current);
      }
      return lastRequest.current.key;
    },
    [draftKey],
  );
}
