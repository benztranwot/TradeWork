import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

const drafts = new Map<string, FieldValues>();

export function readDraft<T extends FieldValues>(key: string) {
  return drafts.get(key) as T | undefined;
}

export function deleteDraft(key: string) {
  drafts.delete(key);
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
          drafts.set(key, { ...values });
        },
      }),
    [key, subscribe],
  );
}
