import type { JobSummary } from "@/api/jobs";

const dayMs = 86_400_000;

export function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatBudget({
  budgetMin,
  budgetMax,
}: Pick<JobSummary, "budgetMin" | "budgetMax">) {
  return budgetMin === budgetMax
    ? formatDollars(budgetMin)
    : `${formatDollars(budgetMin)}–${formatDollars(budgetMax)}`;
}

export function formatDays(days: number) {
  return days === 1 ? "1 day" : `${days} days`;
}

export function formatBidCount(count: number) {
  if (count === 0) {
    return "No bids yet";
  }
  return count === 1 ? "1 bid" : `${count} bids`;
}

function startOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

export function formatDate(timestamp: string, now = new Date()) {
  const date = new Date(timestamp.replace(/(\.\d{3})\d+/, "$1"));
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / dayMs);

  if (daysAgo <= 0) {
    return "today";
  }
  if (daysAgo === 1) {
    return "yesterday";
  }
  if (daysAgo < 7) {
    return `${daysAgo} days ago`;
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}
