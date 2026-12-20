const AUTH_PATH_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/update-password",
  "/auth/",
];

/**
 * Validates internal post-auth redirect targets to prevent open redirects and auth loops.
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
    !/[^\x20-\x7E]/.test(value) &&
    !AUTH_PATH_PREFIXES.some((prefix) => value === prefix || value.startsWith(prefix))
  ) {
    return value;
  }
  return fallback;
}
