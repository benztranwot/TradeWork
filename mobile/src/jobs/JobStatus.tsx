import type { JobSummary } from "@/api/jobs";
import { StatusBadge } from "@/ui/StatusBadge";

export function JobStatus({ status }: { status: JobSummary["status"] }) {
  return (
    <StatusBadge label={status} tone={status === "Open" ? "info" : "success"} />
  );
}
