import { getApiBaseUrl } from "@/lib/api";

export type PwnedPasswordResult = {
  breached: boolean;
  count: number;
};

export const BREACHED_PASSWORD_MESSAGE =
  "This password appeared in a public data breach. Please choose a different password.";

async function sha1HexUpper(value: string): Promise<string | null> {
  if (typeof globalThis.crypto?.subtle?.digest !== "function") {
    return null;
  }
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Checks whether a password appears in known public data breaches using the
 * k-anonymity SHA-1 prefix model via our Worker proxy. Only the first 5 hex
 * characters of the hash ever leave the browser; fails open if the check is
 * unavailable so account creation/resets are never blocked by an outage.
 */
export async function checkPwnedPassword(
  password: string,
): Promise<PwnedPasswordResult> {
  if (!password) return { breached: false, count: 0 };

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) return { breached: false, count: 0 };

  let hashHex: string | null = null;
  try {
    hashHex = await sha1HexUpper(password);
  } catch {
    return { breached: false, count: 0 };
  }
  if (!hashHex || hashHex.length < 6) {
    return { breached: false, count: 0 };
  }

  const prefix = hashHex.slice(0, 5);
  const suffix = hashHex.slice(5);
  const apiBase = baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;

  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(5_000)
        : undefined;
    const response = await fetch(`${apiBase}/security/pwned-range/${prefix}`, {
      method: "GET",
      credentials: "omit",
      headers: { Accept: "text/plain" },
      signal,
    });
    if (!response.ok) {
      return { breached: false, count: 0 };
    }

    const text = await response.text();
    for (const line of text.split(/\r?\n/)) {
      const separator = line.indexOf(":");
      if (separator <= 0) continue;
      const lineSuffix = line.slice(0, separator).trim().toUpperCase();
      if (lineSuffix !== suffix) continue;
      const count = Number.parseInt(line.slice(separator + 1).trim(), 10);
      if (Number.isFinite(count) && count > 0) {
        return { breached: true, count };
      }
      return { breached: false, count: 0 };
    }
    return { breached: false, count: 0 };
  } catch {
    return { breached: false, count: 0 };
  }
}
