export const GENMAGIC_API_BASE = "https://genmagic.co/api/v1";
const CLIENT_HEADER = "fastgpt-plugin/0.1.0";

type RequestOptions = {
  apiKey: unknown;
  method: "GET" | "POST";
  path: string;
  body?: Record<string, unknown>;
  timeoutMs: number;
  signal?: AbortSignal | undefined;
};

const STATUS_MESSAGES: Record<number, string> = {
  401: "GenMagic rejected the API key (401). Check your key at https://genmagic.co/get-api-key.",
  402: "Insufficient GenMagic credit balance (402). Top up from $5 at https://genmagic.co/pricing.",
  403: "GenMagic refused this request (403).",
  404: "Requested GenMagic resource or job was not found (404).",
  429: "GenMagic rate limit reached (429). Retry shortly.",
};

function extractErrorMessage(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const record = data as Record<string, unknown>;
  const err = record.error;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const msg = (err as Record<string, unknown>).message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }
  return undefined;
}

/** The checkout link GenMagic signs for this account when a request costs more than its balance. Only our own page. */
function extractPayUrl(data: unknown): string | undefined {
  const err = data && typeof data === "object" ? (data as Record<string, unknown>).error : undefined;
  const value = err && typeof err === "object" ? (err as Record<string, unknown>).pay_url : undefined;
  if (typeof value !== "string" || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  return url.origin === new URL(GENMAGIC_API_BASE).origin && url.pathname === "/pay" ? url.href : undefined;
}

export function checkApiKey(apiKey: unknown): string {
  const key = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!/^[\x21-\x7e]+$/.test(key)) {
    throw new Error(
      "GenMagic API key is missing or contains invalid characters. Paste your key from https://genmagic.co/get-api-key.",
    );
  }
  return key;
}

function buildStatusError(status: number, detail: string, payUrl?: string): Error {
  if (status === 402 && payUrl) {
    return new Error(
      `Insufficient GenMagic credit balance (402). Nothing was made or charged. Add credit from $5, no sign-in needed: ${payUrl}`,
    );
  }
  const known = STATUS_MESSAGES[status];
  if (known) return new Error(known);
  if (status >= 500) {
    return new Error(`GenMagic service error (${status}). Please try again later.`);
  }
  return new Error(`GenMagic API error (${status}): ${detail}`);
}

export async function genmagicJsonRequest<T>({
  apiKey,
  method,
  path,
  body,
  timeoutMs,
  signal,
}: RequestOptions): Promise<{ data: T; headers: Headers }> {
  const key = checkApiKey(apiKey);
  const timeout = AbortSignal.timeout(timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${GENMAGIC_API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "X-GenMagic-Client": CLIENT_HEADER,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (timeout.aborted) {
      throw new Error(`GenMagic request timed out after ${timeoutMs / 1000}s.`);
    }
    if (signal?.aborted) {
      throw new Error("GenMagic request was cancelled.");
    }
    throw new Error(
      `GenMagic request failed (${(error as Error)?.name || "network error"}).`,
    );
  }

  const data = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    const detail = (extractErrorMessage(data) || response.statusText || "Unknown error")
      .split(key)
      .join("[redacted]")
      .slice(0, 300);
    throw buildStatusError(response.status, detail, extractPayUrl(data));
  }

  return { data: (data ?? {}) as T, headers: response.headers };
}

export async function genmagicMediaRequest({
  apiKey,
  path,
  body,
  timeoutMs,
  signal,
}: Omit<RequestOptions, "method">): Promise<{ headers: Headers; byteLength: number }> {
  const key = checkApiKey(apiKey);
  const timeout = AbortSignal.timeout(timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${GENMAGIC_API_BASE}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "X-GenMagic-Client": CLIENT_HEADER,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body ?? {}),
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (timeout.aborted) {
      throw new Error(`GenMagic request timed out after ${timeoutMs / 1000}s.`);
    }
    if (signal?.aborted) {
      throw new Error("GenMagic request was cancelled.");
    }
    throw new Error(
      `GenMagic request failed (${(error as Error)?.name || "network error"}).`,
    );
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as unknown;
    const detail = (extractErrorMessage(data) || response.statusText || "Unknown error")
      .split(key)
      .join("[redacted]")
      .slice(0, 300);
    throw buildStatusError(response.status, detail, extractPayUrl(data));
  }

  const buffer = await response.arrayBuffer();
  return { headers: response.headers, byteLength: buffer.byteLength };
}
