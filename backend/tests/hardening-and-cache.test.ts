import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { IncomingMessage } from "node:http";

import { createApp } from "../src/app";
import { InMemoryCacheStore } from "../src/services/cache.service";
import { CertificationsService } from "../src/services/certifications.service";
import { LessonsService } from "../src/services/lessons.service";
import { classify, type RateLimitOptions } from "../src/services/rate-limit.service";
import { SupabaseService } from "../src/services/supabase.service";
import { updateProfileSchema } from "../src/schemas/progress.schema";
import { submitChallengeSchema } from "../src/schemas/challenges.schema";
import { adminUserIdParamsSchema } from "../src/schemas/admin.schema";

describe("Hardening, caching, and observability", () => {
  it("deduplicates concurrent cache misses and evicts LRU entries", async () => {
    const cache = new InMemoryCacheStore(2);
    let loads = 0;

    const [a, b] = await Promise.all([
      cache.getOrSet("k1", 5_000, async () => {
        loads += 1;
        return "v1";
      }),
      cache.getOrSet("k1", 5_000, async () => {
        loads += 1;
        return "v1";
      }),
    ]);

    assert.equal(a, "v1");
    assert.equal(b, "v1");
    assert.equal(loads, 1);

    await cache.set("k2", "v2", 5_000);
    // Touch k1 so k2 becomes the least-recently-used key.
    assert.equal(await cache.get("k1"), "v1");
    await cache.set("k3", "v3", 5_000);

    assert.equal(await cache.get("k2"), null);
    assert.equal(await cache.get("k1"), "v1");
    assert.equal(await cache.get("k3"), "v3");
  });

  it("omits user_id from public certificate verification", async () => {
    const certs = new CertificationsService(undefined, new LessonsService());
    const issued = await certs.issueForModule({
      userId: "user-secret-id",
      moduleIdOrSlug: "introduction-to-operating-systems",
    });

    const verified = await certs.findOne(issued.certification.certificate_code);
    assert.ok(verified);
    assert.equal("user_id" in verified, false);
    assert.equal(verified.certificate_code, issued.certification.certificate_code);
  });

  it("validates params, profile control characters, and challenge answer limits", () => {
    assert.equal(
      adminUserIdParamsSchema.safeParse({ id: "not-a-uuid" }).success,
      false,
    );
    assert.equal(
      adminUserIdParamsSchema.safeParse({
        id: "11111111-1111-4111-8111-111111111111",
      }).success,
      true,
    );
    assert.equal(
      updateProfileSchema.safeParse({ fullName: "Alice\r\nBcc: evil@x.com" })
        .success,
      false,
    );
    assert.equal(
      updateProfileSchema.safeParse({ avatarUrl: "http://evil.example/a.png" })
        .success,
      false,
    );
    assert.equal(
      updateProfileSchema.safeParse({ avatarUrl: "https://evil.example/track.png" })
        .success,
      false,
    );
    assert.equal(
      updateProfileSchema.safeParse({
        avatarUrl: "https://xylsyewacwblnzkueggu.supabase.co/storage/v1/object/public/avatars/u/avatar.webp",
      }).success,
      true,
    );
    assert.equal(
      updateProfileSchema.safeParse({
        avatarUrl: "https://lh3.googleusercontent.com/a/example",
      }).success,
      true,
    );
    assert.equal(
      submitChallengeSchema.safeParse({ answer: "x".repeat(16_385) }).success,
      false,
    );
  });

  it("rate-limits /api/certifications/verify/ in the stricter auth bucket", () => {
    const opts: RateLimitOptions = {
      enabled: true,
      windowMs: 60_000,
      globalMax: 300,
      authMax: 30,
      writeMax: 60,
      healthMax: 120,
    };
    const req = {
      url: "/api/certifications/verify/ABC-123",
      method: "GET",
    } as IncomingMessage;
    assert.deepEqual(classify(req, opts), { name: "auth", max: 30 });
  });

  it("rate-limits the password-breach proxy in the stricter auth bucket", () => {
    const opts: RateLimitOptions = {
      enabled: true,
      windowMs: 60_000,
      globalMax: 300,
      authMax: 30,
      writeMax: 60,
      healthMax: 120,
    };
    const req = {
      url: "/api/security/pwned-range/5BAA6",
      method: "GET",
    } as IncomingMessage;
    assert.deepEqual(classify(req, opts), { name: "auth", max: 30 });
  });

  it("attaches X-Request-Id and rejects invalid cert codes with 400", async () => {
    const offlineSupabase = new SupabaseService({
      supabaseUrl: null,
      supabaseAnonKey: null,
      supabaseServiceRoleKey: null,
    });
    const app = createApp({
      enableRateLimit: false,
      supabase: offlineSupabase,
      warmAdmin: false,
    });
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const res = await fetch(
        `http://127.0.0.1:${port}/api/certifications/verify/bad!code`,
      );
      assert.equal(res.status, 400);
      assert.ok(res.headers.get("x-request-id"));
    } finally {
      server.close();
    }
  });
});
