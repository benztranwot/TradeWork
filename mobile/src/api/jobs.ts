import { z } from "zod";

import { apiRequest } from "./client";
import {
  cursorPageSchema,
  pageSchema,
  type CursorPage,
  type Page,
} from "./page";

const tradeSchema = z.object({
  id: z.number(),
  name: z.string(),
});

const jobSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  tradeName: z.string(),
  budgetMin: z.number(),
  budgetMax: z.number(),
  zip: z.string(),
  status: z.enum(["Open", "Awarded"]),
  createdAt: z.string(),
});

const clientJobSchema = jobSummarySchema.extend({
  bidCount: z.number().optional(),
});

const jobDetailsSchema = jobSummarySchema.extend({
  description: z.string(),
});

const jobContactSchema = z.object({
  name: z.string(),
  email: z.string(),
});

export const dollarsSchema = z
  .string()
  .trim()
  .regex(
    /^\$?\s*([0-9]+|[0-9]{1,3}(,[0-9]{3})+)(\.00?)?$/,
    "Enter one amount in whole dollars, like 250 or $1,200.",
  )
  .transform((value) => value.replace(/\..*$/, "").replace(/[^0-9]/g, ""))
  .refine(
    (value) => Number(value) >= 1 && Number(value) <= 1_000_000,
    "Enter an amount from $1 to $1,000,000.",
  );

export const postJobSchema = z
  .object({
    tradeId: z.number("Choose a trade."),
    title: z
      .string()
      .trim()
      .min(1, "Enter a title.")
      .max(100, "Use 100 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(1, "Describe the work.")
      .max(4000, "Use 4,000 characters or fewer."),
    budgetMin: dollarsSchema,
    budgetMax: dollarsSchema,
    zip: z
      .string()
      .trim()
      .regex(/^[0-9]{5}$/, "Enter a 5-digit ZIP code."),
  })
  .refine(
    ({ budgetMin, budgetMax }) =>
      !dollarsSchema.safeParse(budgetMin).success ||
      !dollarsSchema.safeParse(budgetMax).success ||
      Number(budgetMax) >= Number(budgetMin),
    {
      message: "The maximum can't be lower than the minimum.",
      path: ["budgetMax"],
    },
  );

export type Trade = z.infer<typeof tradeSchema>;
export type JobSummary = z.infer<typeof jobSummarySchema>;
export type ClientJob = z.infer<typeof clientJobSchema>;
export type JobContact = z.infer<typeof jobContactSchema>;
export type JobDetails = z.infer<typeof jobDetailsSchema>;
export type PostJobInput = z.infer<typeof postJobSchema>;

export async function getTrades(signal?: AbortSignal): Promise<Trade[]> {
  const body = await apiRequest("/api/v1/trades", { signal });
  return z.array(tradeSchema).parse(body);
}

export async function postJob(
  accessToken: string,
  input: PostJobInput,
  getIdempotencyKey: (requestBody: unknown) => string,
): Promise<JobDetails> {
  const requestBody = {
    ...input,
    budgetMin: Number(input.budgetMin),
    budgetMax: Number(input.budgetMax),
  };
  const body = await apiRequest("/api/v1/jobs", {
    method: "POST",
    accessToken,
    idempotencyKey: getIdempotencyKey(requestBody),
    body: requestBody,
  });
  return jobDetailsSchema.parse(body);
}

export async function getMyJobs(
  accessToken: string,
  page: number,
  signal?: AbortSignal,
): Promise<Page<ClientJob>> {
  const body = await apiRequest(`/api/v1/jobs/mine?page=${page}`, {
    accessToken,
    signal,
  });
  return pageSchema(clientJobSchema).parse(body);
}

export async function getJobFeed(
  accessToken: string,
  tradeId: number | undefined,
  cursor: string | null,
  signal?: AbortSignal,
): Promise<CursorPage<JobSummary>> {
  const params = new URLSearchParams();
  if (tradeId !== undefined) {
    params.set("tradeId", String(tradeId));
  }
  if (cursor !== null) {
    params.set("cursor", cursor);
  }

  const body = await apiRequest(`/api/v1/jobs/feed?${params}`, {
    accessToken,
    signal,
  });
  return cursorPageSchema(jobSummarySchema).parse(body);
}

export async function getJob(
  accessToken: string,
  id: string,
  signal?: AbortSignal,
): Promise<JobDetails> {
  const body = await apiRequest(`/api/v1/jobs/${encodeURIComponent(id)}`, {
    accessToken,
    signal,
  });
  return jobDetailsSchema.parse(body);
}

export async function getJobContact(
  accessToken: string,
  jobId: string,
  signal?: AbortSignal,
): Promise<JobContact> {
  const body = await apiRequest(
    `/api/v1/jobs/${encodeURIComponent(jobId)}/contact`,
    { accessToken, signal },
  );
  return jobContactSchema.parse(body);
}
