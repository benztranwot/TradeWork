import type { Bid } from "@/api/bids";

export const bidTones = {
  Pending: "warning",
  Accepted: "success",
  Declined: "neutral",
} as const satisfies Record<Bid["status"], string>;

export const proStatusTexts: Record<Bid["status"], string> = {
  Pending: "Waiting for the client",
  Accepted: "Won",
  Declined: "Not chosen",
};
