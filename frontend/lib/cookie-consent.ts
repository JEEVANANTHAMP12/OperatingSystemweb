import { saveCookieConsentRemote } from "@/lib/api-service";

export type CookieConsentAction =
  | "accept_all"
  | "reject_non_essential"
  | "custom";

export type CookieCategory = "essential" | "preferences" | "analytics";

export type CookieConsentPreferences = {
  visitorId: string;
  essential: true;
  preferences: boolean;
  analytics: boolean;
  action: CookieConsentAction;
  policyVersion: string;
  updatedAt: string;
};

export const COOKIE_POLICY_VERSION = "2026-12";
export const COOKIE_CONSENT_STORAGE_KEY = "os-learn:cookie-consent-v1";
export const COOKIE_CONSENT_COOKIE_NAME = "os_learn_cookie_consent";
export const VISITOR_ID_STORAGE_KEY = "os-learn:visitor-id";
export const COOKIE_CONSENT_CHANGED_EVENT = "os-learn:cookie-consent-changed";
export const OPEN_COOKIE_SETTINGS_EVENT = "os-learn:open-cookie-settings";

function generateVisitorId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "server-visitor";
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const created = generateVisitorId();
    window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateVisitorId();
  }
}

function parseConsentPayload(raw: string): CookieConsentPreferences | null {
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof parsed.preferences !== "boolean" ||
      typeof parsed.analytics !== "boolean"
    ) {
      return null;
    }
    return {
      visitorId:
        typeof parsed.visitorId === "string" && parsed.visitorId.length >= 8
          ? parsed.visitorId
          : getOrCreateVisitorId(),
      essential: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      action:
        parsed.action === "accept_all" ||
        parsed.action === "reject_non_essential" ||
        parsed.action === "custom"
          ? parsed.action
          : "custom",
      policyVersion:
        typeof parsed.policyVersion === "string"
          ? parsed.policyVersion
          : COOKIE_POLICY_VERSION,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function readConsentCookie(): CookieConsentPreferences | null {
  if (typeof document === "undefined") return null;
  try {
    const entries = document.cookie.split(";").map((part) => part.trim());
    const prefix = `${COOKIE_CONSENT_COOKIE_NAME}=`;
    const match = entries.find((entry) => entry.startsWith(prefix));
    if (!match) return null;
    const decoded = decodeURIComponent(match.slice(prefix.length));
    return parseConsentPayload(decoded);
  } catch {
    return null;
  }
}

function writeConsentCookie(prefs: CookieConsentPreferences): void {
  if (typeof document === "undefined") return;
  try {
    const encoded = encodeURIComponent(JSON.stringify(prefs));
    const secure =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors in restricted contexts.
  }
}

export function readCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed = parseConsentPayload(raw);
      if (parsed) return parsed;
    }
  } catch {
    // Fall back to reading the cookie directly.
  }
  return readConsentCookie();
}

export function hasCookieConsent(category: CookieCategory): boolean {
  if (category === "essential") return true;
  const saved = readCookieConsent();
  if (!saved) return false;
  return Boolean(saved[category]);
}

export function openCookieSettings(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export async function saveCookieConsent(params: {
  preferences: boolean;
  analytics: boolean;
  action: CookieConsentAction;
  accessToken?: string | null;
}): Promise<CookieConsentPreferences> {
  const visitorId = getOrCreateVisitorId();
  const next: CookieConsentPreferences = {
    visitorId,
    essential: true,
    preferences: params.preferences,
    analytics: params.analytics,
    action: params.action,
    policyVersion: COOKIE_POLICY_VERSION,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify(next),
      );
      if (!next.preferences) {
        window.localStorage.removeItem("os_learn_contributors_v1");
      }
    } catch {
      // Ignore storage errors.
    }
    writeConsentCookie(next);
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, { detail: next }),
    );
  }

  // Collect and store the user's choice on the backend API when available.
  void saveCookieConsentRemote(
    {
      visitorId: next.visitorId,
      essential: true,
      preferences: next.preferences,
      analytics: next.analytics,
      action: next.action,
      policyVersion: next.policyVersion,
    },
    params.accessToken,
  ).catch(() => {});

  return next;
}
