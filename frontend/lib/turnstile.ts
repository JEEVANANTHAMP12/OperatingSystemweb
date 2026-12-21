export type TurnstileAction =
  | "login"
  | "signup"
  | "password_reset"
  | "resend_signup";

export type TurnstileStatus =
  | "loading"
  | "ready"
  | "verified"
  | "error"
  | "expired";

export const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? "";

export const isTurnstileEnabled = TURNSTILE_SITE_KEY.length > 0;

export function getTurnstilePendingMessage(status: TurnstileStatus): string {
  if (status === "error") {
    return "Human verification could not load. Please allow challenges.cloudflare.com and refresh the page.";
  }
  if (status === "expired") {
    return "Human verification expired. Please complete the check again.";
  }
  return "Please wait for human verification to complete.";
}
