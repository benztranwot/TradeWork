import { z } from "zod";

export type Page<T> = { items: T[]; nextPage: number | null };

export function pageSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    nextPage: z.number().nullable(),
  });
}

export type CursorPage<T> = { items: T[]; nextCursor: string | null };

export function cursorPageSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    nextCursor: z.string().nullable(),
  });
}
