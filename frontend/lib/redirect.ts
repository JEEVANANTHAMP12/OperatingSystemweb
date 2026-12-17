/**
 * Validates internal post-auth redirect targets to prevent open redirects.
 */
export function safeRedirectPath(
  value?: string | null,
  fallback = "/dashboard",
): string {
  if (
    value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !value.includes("..") &&
    !/[^\x20-\x7E]/.test(value)
  ) {
    return value;
  }
  return fallback;
}
