import type { JobSummary } from "@/api/jobs";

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

export function formatDate(timestamp: string) {
  const milliseconds = timestamp.replace(/(\.\d{3})\d+/, "$1");
  return new Date(milliseconds).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
