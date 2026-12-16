export const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "";

const defaultTimeoutMs = 10_000;

type ApiGetOptions = { signal?: AbortSignal; timeoutMs?: number };

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    super(`Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export async function apiGet<T>(
  path: string,
  { signal, timeoutMs = defaultTimeoutMs }: ApiGetOptions = {},
): Promise<T> {
  if (!apiBaseUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is not set");
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);

  if (signal?.aborted) {
    abort();
  }
  signal?.addEventListener("abort", abort);

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      throw new ApiError(response.status, body);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (controller.signal.aborted && !signal?.aborted) {
      throw new Error(`Request timed out after ${timeoutMs / 1000} s`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
