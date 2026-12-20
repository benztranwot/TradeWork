import { z } from "zod";

import { apiRequest } from "./client";
import { dollarsSchema } from "./jobs";
import { pageSchema, type Page } from "./page";

const bidStatusSchema = z.enum(["Pending", "Accepted", "Declined"]);

const bidSchema = z.object({
  id: z.string(),
  proName: z.string(),
  amount: z.number(),
  estimatedDays: z.number(),
  message: z.string(),
  status: bidStatusSchema,
  createdAt: z.string(),
});

const myBidSchema = z.object({
  id: z.string(),
  jobId: z.string(),
  jobTitle: z.string(),
  tradeName: z.string(),
  zip: z.string(),
  amount: z.number(),
  estimatedDays: z.number(),
  status: bidStatusSchema,
  createdAt: z.string(),
});

export const placeBidSchema = z.object({
  amount: dollarsSchema,
  estimatedDays: z
    .string()
    .trim()
    .regex(/^[0-9]+$/, "Enter a whole number, like 2. Use 1 for anything up to a day.")
    .refine(
      (value) => Number(value) >= 1 && Number(value) <= 365,
      "Enter 1 to 365 days. Use 1 for anything shorter.",
    ),
  message: z
    .string()
    .trim()
    .min(1, "Write a message to the client.")
    .max(2000, "Use 2,000 characters or fewer."),
});

export type Bid = z.infer<typeof bidSchema>;
export type MyBid = z.infer<typeof myBidSchema>;
export type PlaceBidInput = z.infer<typeof placeBidSchema>;

function bidsPath(jobId: string) {
  return `/api/v1/jobs/${encodeURIComponent(jobId)}/bids`;
}

export async function getBids(
  accessToken: string,
  jobId: string,
  signal?: AbortSignal,
): Promise<Bid[]> {
  const body = await apiRequest(bidsPath(jobId), { accessToken, signal });
  return z.array(bidSchema).parse(body);
}

export async function getMyBids(
  accessToken: string,
  page: number,
  signal?: AbortSignal,
): Promise<Page<MyBid>> {
  const body = await apiRequest(`/api/v1/bids/mine?page=${page}`, {
    accessToken,
    signal,
  });
  return pageSchema(myBidSchema).parse(body);
}

export async function placeBid(
  accessToken: string,
  jobId: string,
  input: PlaceBidInput,
  getIdempotencyKey: (requestBody: unknown) => string,
): Promise<Bid> {
  const requestBody = {
    ...input,
    amount: Number(input.amount),
    estimatedDays: Number(input.estimatedDays),
  };
  const body = await apiRequest(bidsPath(jobId), {
    method: "POST",
    accessToken,
    idempotencyKey: getIdempotencyKey(requestBody),
    body: requestBody,
  });
  return bidSchema.parse(body);
}

export async function acceptBid(
  accessToken: string,
  jobId: string,
  bidId: string,
): Promise<Bid> {
  const body = await apiRequest(
    `${bidsPath(jobId)}/${encodeURIComponent(bidId)}/accept`,
    { method: "POST", accessToken },
  );
  return bidSchema.parse(body);
}
