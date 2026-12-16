import { ApiError, apiGet } from "./client";

const coldStartTimeoutMs = 90_000;

export type HealthStatus = "Healthy" | "Degraded" | "Unhealthy";

export type HealthCheck = { status: HealthStatus; durationMs: number };

export type HealthReport = {
  status: HealthStatus;
  totalDurationMs: number;
  checks: Record<string, HealthCheck>;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHealthStatus(value: unknown): value is HealthStatus {
  return value === "Healthy" || value === "Degraded" || value === "Unhealthy";
}

function isHealthCheck(value: unknown): value is HealthCheck {
  return (
    isObject(value) &&
    isHealthStatus(value.status) &&
    typeof value.durationMs === "number"
  );
}

function isHealthReport(value: unknown): value is HealthReport {
  return (
    isObject(value) &&
    isHealthStatus(value.status) &&
    typeof value.totalDurationMs === "number" &&
    isObject(value.checks) &&
    Object.values(value.checks).every(isHealthCheck)
  );
}

export async function getReadiness(
  signal?: AbortSignal,
): Promise<HealthReport> {
  let body: unknown;

  try {
    body = await apiGet<unknown>("/health/ready", {
      signal,
      timeoutMs: coldStartTimeoutMs,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 503 &&
      isHealthReport(error.body)
    ) {
      return error.body;
    }
    throw error;
  }

  if (!isHealthReport(body)) {
    throw new Error("Unexpected health response");
  }

  return body;
}
