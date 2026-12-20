import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

type SentRequest = { body: string; key: string };
type Draft = { values?: FieldValues; request?: SentRequest };

const drafts = new Map<string, Draft>();

export function readDraft<T extends FieldValues>(key: string) {
  return drafts.get(key)?.values as T | undefined;
}

export function readSentRequest(key: string) {
  return drafts.get(key)?.request;
}

export function saveSentRequest(key: string, request: SentRequest) {
  drafts.set(key, { ...drafts.get(key), request });
}

export function deleteDraftIfUnchanged(
  key: string,
  values: FieldValues | undefined,
) {
  if (drafts.get(key)?.values === values) {
    drafts.delete(key);
  }
}

export function deleteAllDrafts() {
  drafts.clear();
}

export function useSaveDraft<T extends FieldValues, C, O>(
  key: string,
  { subscribe }: UseFormReturn<T, C, O>,
) {
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => {
          drafts.set(key, { ...drafts.get(key), values: { ...values } });
        },
      }),
    [key, subscribe],
  );
}
