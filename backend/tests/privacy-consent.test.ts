import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";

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
  it("stores visitor cookie choices, sets Set-Cookie, and validates input", async () => {
    const app = createApp({
      supabase: new SupabaseService({}),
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
      assert.equal(res.status, 201);
      const setCookie = res.headers.get("set-cookie") ?? "";
      assert.match(setCookie, /os_learn_cookie_consent=/);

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
    });
  });
});
