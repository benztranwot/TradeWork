const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "";

const timeoutMs = 90_000;

type ApiRequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
};

export class ApiError extends Error {
  readonly status: number;
  readonly title: string | null;

  constructor(status: number, title: string | null) {
    super(`Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.title = title;
  }
}

function readTitle(body: unknown) {
  if (typeof body === "object" && body !== null && "title" in body) {
    return typeof body.title === "string" ? body.title : null;
  }
  return null;
}

export async function apiRequest(
  path: string,
  {
    method = "GET",
    body,
    accessToken,
    idempotencyKey,
    signal,
  }: ApiRequestOptions = {},
): Promise<unknown> {
  if (!apiBaseUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is not set");
  }

  if (!__DEV__ && !apiBaseUrl.startsWith("https://")) {
    throw new Error("EXPO_PUBLIC_API_URL must use HTTPS");
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);

  if (signal?.aborted) {
    abort();
  }
  signal?.addEventListener("abort", abort);

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody: unknown = await response.json().catch(() => null);
      throw new ApiError(response.status, readTitle(errorBody));
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export function describeError(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error.status === 429) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (error.status === 404) {
    return "We couldn't find what you were looking for.";
  }
  if (error.status === 401 || error.status === 409) {
    return error.title ?? "Please check your details and try again.";
  }
  return "Something went wrong. Please try again.";
}
