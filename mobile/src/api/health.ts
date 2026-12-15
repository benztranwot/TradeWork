import { ApiError, apiGet } from "./client";

export type HealthStatus = "Healthy" | "Degraded" | "Unhealthy";

export type HealthReport = {
  status: HealthStatus;
  totalDurationMs: number;
  checks: Record<string, { status: HealthStatus; durationMs: number }>;
};

export async function getReadiness(
  signal?: AbortSignal,
): Promise<HealthReport> {
  try {
    return await apiGet<HealthReport>("/health/ready", signal);
  } catch (error) {
    if (error instanceof ApiError && error.status === 503 && error.body) {
      return error.body as HealthReport;
    }
    throw error;
  }
}
