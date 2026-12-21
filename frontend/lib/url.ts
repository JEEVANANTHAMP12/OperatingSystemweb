/**
 * URL safety helpers for links and images that come from third-party API
 * responses (e.g. the GitHub contributors endpoint). Only `https:` URLs are
 * accepted, optionally restricted to an allowlist of hosts, so a poisoned or
 * MITM'd response can never inject a `javascript:` / `data:` link.
 */
export function isHttpsUrl(
  value: unknown,
  allowedHosts?: readonly string[],
): boolean {
  if (typeof value !== "string" || value.length > 2048) return false;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;

  if (allowedHosts && !allowedHosts.includes(parsed.hostname.toLowerCase())) {
    return false;
  }

  return true;
}
