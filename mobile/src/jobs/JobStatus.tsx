import type { JobSummary } from "@/api/jobs";
import { StatusBadge } from "@/ui/StatusBadge";

const labels: Record<JobSummary["status"], string> = {
  Open: "Open",
  Awarded: "Tradesperson hired",
};

export function JobStatus({ status }: { status: JobSummary["status"] }) {
  return (
    <StatusBadge
      label={labels[status]}
      tone={status === "Open" ? "info" : "success"}
    />
  );
}
