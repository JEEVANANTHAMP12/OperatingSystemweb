import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";
import { CookieConsentService } from "../src/services/privacy.service";

function createConsentSupabase(options: { writeError?: string } = {}): {
  supabase: SupabaseService;
  rows: Map<string, Record<string, unknown>>;
} {
  const rows = new Map<string, Record<string, unknown>>();
  const adminClient = {
    from(table: string) {
      assert.equal(table, "cookie_consents");
      return {
        async upsert(row: Record<string, unknown>) {
          if (options.writeError) {
            return { error: { message: options.writeError } };
          }
          rows.set(String(row.visitor_id), row);
          return { error: null };
        },
        select() {
          return {
            eq(col: string, val: unknown) {
              return {
                async maybeSingle() {
                  if (col === "visitor_id") {
                    const row = rows.get(String(val));
                    return {
                      data: row ? { user_id: row.user_id ?? null } : null,
                      error: null,
                    };
                  }
                  return { data: null, error: null };
                },
              };
            },
            order() {
              return {
                async limit() {
                  return { data: [...rows.values()], error: null };
                },
              };
            },
          };
        },
      };
    },
  };
  return {
    supabase: {
      isAdminConfigured: true,
      getAdminClient: () => adminClient as never,
    } as unknown as SupabaseService,
    rows,
  };
}

async function withServer<T>(
  app: ReturnType<typeof createApp>,
  fn: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const server = await new Promise<import("node:http").Server>((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const address = server.address() as import("node:net").AddressInfo;
  try {
    return await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

describe("Privacy cookie consent collection", () => {
  it("returns an explicit unavailable response when persistent consent storage is not configured", async () => {
    const app = createApp({
      supabase: new SupabaseService({
        supabaseUrl: null,
        supabaseAnonKey: null,
        supabaseServiceRoleKey: null,
      }),
      enableRateLimit: false,
      warmAdmin: false,
    });

    await withServer(app, async (baseUrl) => {
      const invalid = await fetch(`${baseUrl}/api/privacy/cookie-consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "short",
          preferences: true,
          analytics: false,
          action: "custom",
        }),
      });
      assert.equal(invalid.status, 400);

      const res = await fetch(`${baseUrl}/api/privacy/cookie-consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "visitor-12345678",
          essential: true,
          preferences: true,
          analytics: false,
          action: "custom",
          policyVersion: "2026-12",
        }),
      });
      assert.equal(res.status, 503);
      assert.equal(res.headers.get("set-cookie"), null);
      assert.deepEqual(await res.json(), {
        message: "Cookie consent could not be persisted.",
      });
    });
  });

  it("persists cookie choices before returning success and sets the consent cookie", async () => {
    const { supabase, rows } = createConsentSupabase();
    const app = createApp({
      supabase,
      enableRateLimit: false,
      warmAdmin: false,
    });

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/privacy/cookie-consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "visitor-12345678",
          essential: true,
          preferences: true,
          analytics: false,
          action: "custom",
          policyVersion: "2026-12",
        }),
      });
      assert.equal(res.status, 201);
      assert.match(res.headers.get("set-cookie") ?? "", /os_learn_cookie_consent=/);

      const body = (await res.json()) as {
        saved: boolean;
        record: {
          visitorId: string;
          essential: boolean;
          preferences: boolean;
          analytics: boolean;
          action: string;
        };
      };
      assert.equal(body.saved, true);
      assert.equal(body.record.visitorId, "visitor-12345678");
      assert.equal(body.record.essential, true);
      assert.equal(body.record.preferences, true);
      assert.equal(body.record.analytics, false);
      assert.equal(body.record.action, "custom");
      assert.deepEqual(rows.get("visitor-12345678") && {
        visitor_id: rows.get("visitor-12345678")?.visitor_id,
        preferences: rows.get("visitor-12345678")?.preferences,
        analytics: rows.get("visitor-12345678")?.analytics,
        action: rows.get("visitor-12345678")?.action,
      }, {
        visitor_id: "visitor-12345678",
        preferences: true,
        analytics: false,
        action: "custom",
      });
      const history = await new CookieConsentService(supabase).getCollectedConsents();
      assert.equal(history.summary.total, 1);
      assert.equal(history.recent[0]?.visitorId, "visitor-12345678");
    });
  });

  it("does not report consent saved when Supabase returns a persistence error", async () => {
    const { supabase } = createConsentSupabase({
      writeError: "consent table unavailable",
    });
    const app = createApp({
      supabase,
      enableRateLimit: false,
      warmAdmin: false,
    });

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/privacy/cookie-consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "visitor-12345678",
          essential: true,
          preferences: false,
          analytics: false,
          action: "reject_non_essential",
        }),
      });
      assert.equal(res.status, 503);
      assert.equal(res.headers.get("set-cookie"), null);
    });
  });

  it("refuses unauthenticated overwrite of a consent record linked to a user", async () => {
    const { supabase, rows } = createConsentSupabase();
    rows.set("visitor-owned-1234", {
      visitor_id: "visitor-owned-1234",
      user_id: "user-owner-uuid",
      essential: true,
      preferences: true,
      analytics: true,
      action: "accept_all",
    });
    const app = createApp({
      supabase,
      enableRateLimit: false,
      warmAdmin: false,
    });

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/privacy/cookie-consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "visitor-owned-1234",
          essential: true,
          preferences: false,
          analytics: false,
          action: "reject_non_essential",
        }),
      });
      assert.equal(res.status, 403);
      assert.equal(res.headers.get("set-cookie"), null);
      assert.equal(rows.get("visitor-owned-1234")?.user_id, "user-owner-uuid");
      assert.equal(rows.get("visitor-owned-1234")?.analytics, true);
    });
  });
});
