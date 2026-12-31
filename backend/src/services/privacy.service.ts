import type { SupabaseService } from "./supabase.service";
import type { CookieConsentInput } from "../schemas/privacy.schema";

export type CookieConsentRecord = {
  visitorId: string;
  userId: string | null;
  userEmail: string | null;
  essential: true;
  preferences: boolean;
  analytics: boolean;
  action: "accept_all" | "reject_non_essential" | "custom";
  policyVersion: string;
  updatedAt: string;
};

export type CookieConsentSummary = {
  total: number;
  acceptAll: number;
  rejectNonEssential: number;
  custom: number;
  preferencesEnabled: number;
  analyticsEnabled: number;
};

const MAX_RECORDS = 500;

export class CookieConsentStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CookieConsentStorageError";
  }
}

export class CookieConsentOwnershipError extends Error {
  constructor(message = "Cannot modify cookie consent linked to another account.") {
    super(message);
    this.name = "CookieConsentOwnershipError";
  }
}

/**
 * Collects and persists visitor/user cookie consent choices.
 * Stores the latest state per visitor in Supabase (`cookie_consents` table).
 */
export class CookieConsentService {
  private readonly recordsByVisitor = new Map<string, CookieConsentRecord>();

  constructor(private readonly supabase?: SupabaseService) {}

  async recordConsent(
    input: CookieConsentInput,
    actor?: { userId: string | null; userEmail: string | null },
  ): Promise<CookieConsentRecord> {
    const record: CookieConsentRecord = {
      visitorId: input.visitorId,
      userId: actor?.userId ?? null,
      userEmail: actor?.userEmail ?? null,
      essential: true,
      preferences: input.preferences,
      analytics: input.analytics,
      action: input.action,
      policyVersion: input.policyVersion ?? "2026-12",
      updatedAt: new Date().toISOString(),
    };

    if (!this.supabase?.isAdminConfigured) {
      throw new CookieConsentStorageError(
        "Cookie consent storage is not configured. Set SUPABASE_SERVICE_ROLE_KEY.",
      );
    }

    const adminClient = this.supabase.getAdminClient();
    const { data: existing, error: existingErr } = await adminClient
      .from("cookie_consents")
      .select("user_id")
      .eq("visitor_id", record.visitorId)
      .maybeSingle();
    if (existingErr) {
      throw new CookieConsentStorageError(
        `Failed to read cookie consent: ${existingErr.message}`,
      );
    }

    const existingUserId =
      existing && typeof (existing as { user_id?: unknown }).user_id === "string"
        ? (existing as { user_id: string }).user_id
        : null;
    if (existingUserId && existingUserId !== record.userId) {
      throw new CookieConsentOwnershipError();
    }

    const { error } = await adminClient
      .from("cookie_consents")
      .upsert(
        {
          visitor_id: record.visitorId,
          user_id: existingUserId ?? record.userId,
          essential: record.essential,
          preferences: record.preferences,
          analytics: record.analytics,
          action: record.action,
          policy_version: record.policyVersion,
          updated_at: record.updatedAt,
        },
        { onConflict: "visitor_id" },
      );
    if (error) {
      throw new CookieConsentStorageError(
        `Failed to persist cookie consent: ${error.message}`,
      );
    }

    if (
      !this.recordsByVisitor.has(record.visitorId) &&
      this.recordsByVisitor.size >= MAX_RECORDS
    ) {
      const oldestKey = this.recordsByVisitor.keys().next().value;
      if (oldestKey) this.recordsByVisitor.delete(oldestKey);
    }
    this.recordsByVisitor.delete(record.visitorId);
    this.recordsByVisitor.set(record.visitorId, record);

    return record;
  }

  async getCollectedConsents(): Promise<{
    summary: CookieConsentSummary;
    recent: CookieConsentRecord[];
  }> {
    let records = [...this.recordsByVisitor.values()].reverse();

    if (!this.supabase?.isAdminConfigured) {
      throw new CookieConsentStorageError(
        "Cookie consent storage is not configured. Set SUPABASE_SERVICE_ROLE_KEY.",
      );
    }

    const { data, error } = await this.supabase
      .getAdminClient()
      .from("cookie_consents")
      .select(
        "visitor_id, user_id, essential, preferences, analytics, action, policy_version, updated_at",
      )
      .order("updated_at", { ascending: false })
      .limit(200);

    if (error) {
      throw new CookieConsentStorageError(
        `Failed to load cookie consent records: ${error.message}`,
      );
    }

    const memoryByVisitor = new Map(records.map((r) => [r.visitorId, r]));
    records = (data ?? []).map((row) => {
      const raw = row as {
        visitor_id: string;
        user_id: string | null;
        essential: boolean;
        preferences: boolean;
        analytics: boolean;
        action: "accept_all" | "reject_non_essential" | "custom";
        policy_version: string;
        updated_at: string;
      };
      const cached = memoryByVisitor.get(raw.visitor_id);
      return {
        visitorId: raw.visitor_id,
        userId: raw.user_id,
        userEmail: cached?.userEmail ?? null,
        essential: true,
        preferences: Boolean(raw.preferences),
        analytics: Boolean(raw.analytics),
        action: raw.action,
        policyVersion: raw.policy_version || "2026-12",
        updatedAt: raw.updated_at,
      };
    });

    const summary: CookieConsentSummary = {
      total: records.length,
      acceptAll: records.filter((r) => r.action === "accept_all").length,
      rejectNonEssential: records.filter(
        (r) => r.action === "reject_non_essential",
      ).length,
      custom: records.filter((r) => r.action === "custom").length,
      preferencesEnabled: records.filter((r) => r.preferences).length,
      analyticsEnabled: records.filter((r) => r.analytics).length,
    };

    return {
      summary,
      recent: records.slice(0, 50),
    };
  }
}
