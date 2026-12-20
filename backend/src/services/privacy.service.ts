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

/**
 * Collects and persists visitor/user cookie consent choices.
 * Stores latest state per visitor in memory and persists to Supabase
 * (`cookie_consents` table) when configured.
 */
export class CookieConsentService {
  private readonly recordsByVisitor = new Map<string, CookieConsentRecord>();
  private dbUnavailable = false;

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

    if (
      !this.recordsByVisitor.has(record.visitorId) &&
      this.recordsByVisitor.size >= MAX_RECORDS
    ) {
      const oldestKey = this.recordsByVisitor.keys().next().value;
      if (oldestKey) this.recordsByVisitor.delete(oldestKey);
    }
    this.recordsByVisitor.delete(record.visitorId);
    this.recordsByVisitor.set(record.visitorId, record);

    if (this.supabase?.isAdminConfigured && !this.dbUnavailable) {
      try {
        const { error } = await this.supabase
          .getAdminClient()
          .from("cookie_consents")
          .upsert(
            {
              visitor_id: record.visitorId,
              user_id: record.userId,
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
          this.dbUnavailable = true;
        }
      } catch {
        this.dbUnavailable = true;
      }
    }

    return record;
  }

  async getCollectedConsents(): Promise<{
    summary: CookieConsentSummary;
    recent: CookieConsentRecord[];
  }> {
    let records = [...this.recordsByVisitor.values()].reverse();

    if (this.supabase?.isAdminConfigured && !this.dbUnavailable) {
      try {
        const { data, error } = await this.supabase
          .getAdminClient()
          .from("cookie_consents")
          .select(
            "visitor_id, user_id, essential, preferences, analytics, action, policy_version, updated_at",
          )
          .order("updated_at", { ascending: false })
          .limit(200);

        if (error) {
          this.dbUnavailable = true;
        } else if (Array.isArray(data) && data.length > 0) {
          const memoryByVisitor = new Map(
            records.map((r) => [r.visitorId, r]),
          );
          records = data.map((row) => {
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
        }
      } catch {
        this.dbUnavailable = true;
      }
    }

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
