export type ApiFetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  token?: string | null;
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
  retries?: number;
};

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfterSeconds: number | null;

  constructor(message: string, status: number, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/**
 * Validates `VITE_API_URL` before any request is made:
 * - the value must parse as an http(s) URL in every mode;
 * - production builds only ever call HTTPS endpoints (loopback HTTP stays
 *   allowed so `vite preview` against a local API keeps working).
 * Returns null when the URL must not be used — callers surface the generic
 * "API is not configured" error instead of silently leaking traffic.
 */
function resolveSecureBaseUrl(configured: string): string | null {
  const normalized = configured.replace(/\/$/, "");

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    console.error("[api] VITE_API_URL is not a valid URL:", configured);
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    console.error("[api] VITE_API_URL must be http(s):", normalized);
    return null;
  }

  if (
    import.meta.env.PROD &&
    parsed.protocol === "http:" &&
    !isLoopbackHost(parsed.hostname)
  ) {
    console.error(
      "[api] Refusing to call a non-HTTPS API from a production build:",
      normalized,
    );
    return null;
  }

  return normalized;
}

export function getApiBaseUrl(): string | null {
  const configured =
    import.meta.env.VITE_API_URL?.trim() ||
    import.meta.env.NEXT_PUBLIC_API_URL?.trim();

  return configured ? resolveSecureBaseUrl(configured) : null;
}

function extractMessage(data: unknown, status: number): string {
  if (typeof data === "string" && data.trim()) {
    return data.trim();
  }

  if (data && typeof data === "object") {
    const fieldErrors = (data as { fieldErrors?: unknown }).fieldErrors;
    if (fieldErrors && typeof fieldErrors === "object") {
      for (const value of Object.values(fieldErrors as Record<string, unknown>)) {
        if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim()) {
          return value[0].trim();
        }
      }
    }

    const message = (data as { message?: unknown }).message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;

    const error = (data as { error?: unknown }).error;
    if (typeof error === "string") return error;
  }

  return `API request failed with status ${status}.`;
}

function createAbortError(): DOMException {
  return new DOMException("The request was cancelled.", "AbortError");
}

function composeSignal(
  timeoutMs: number,
  external?: AbortSignal,
): { signal: AbortSignal | undefined; timeoutSignal: AbortSignal | undefined } {
  const hasTimeout = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal;
  const timeoutSignal = hasTimeout ? AbortSignal.timeout(timeoutMs) : undefined;
  if (external && timeoutSignal && "any" in AbortSignal) {
    return {
      signal: AbortSignal.any([external, timeoutSignal]),
      timeoutSignal,
    };
  }
  return {
    signal: external ?? timeoutSignal,
    timeoutSignal: external ? undefined : timeoutSignal,
  };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(createAbortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    throw new ApiError(
      "The API is not configured. Please check your API URL configuration.",
      503,
    );
  }

  const method = options.method ?? "GET";
  const apiBase = baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers({ Accept: "application/json" });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const timeoutMs = options.timeoutMs ?? 15_000;
  const maxRetries = options.retries ?? (method === "GET" ? 1 : 0);

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    let response: Response;
    const { signal, timeoutSignal } = composeSignal(timeoutMs, options.signal);
    try {
      response = await fetch(`${apiBase}${normalizedPath}`, {
        method,
        headers,
        body:
          options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: "no-store",
        // Bearer-token auth only — never attach cookies to API calls.
        credentials: "omit",
        signal,
      });
    } catch (error) {
      if (options.signal?.aborted) {
        throw createAbortError();
      }

      const isTimeout =
        Boolean(timeoutSignal?.aborted) ||
        (error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError"));

      if (attempt < maxRetries) {
        await sleep(750 * (attempt + 1), options.signal);
        continue;
      }

      throw new ApiError(
        isTimeout
          ? "The server is taking longer than expected to respond. Please try again."
          : "Unable to connect right now. Check your internet connection and try again.",
        503,
      );
    }

    if (
      attempt < maxRetries &&
      (response.status === 502 || response.status === 503 || response.status === 504)
    ) {
      await sleep(750 * (attempt + 1), options.signal);
      continue;
    }

    const text = await response.text();
    let data: unknown = null;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const retryAfter = Number(response.headers.get("Retry-After"));
      throw new ApiError(
        extractMessage(data, response.status),
        response.status,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
      );
    }

    return data as T;
  }

  throw new ApiError("Unable to reach the service. Please try again.", 503);
}
