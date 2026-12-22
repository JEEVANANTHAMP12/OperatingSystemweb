import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";

import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";
import { classify, type RateLimitOptions } from "../src/services/rate-limit.service";

const RATE_OPTIONS: RateLimitOptions = {
  enabled: true,
  windowMs: 60_000,
  globalMax: 300,
  authMax: 30,
  writeMax: 60,
  healthMax: 120,
};

describe("Boot without Supabase & rate-limit classification", () => {
  it("boots createApp() without Supabase credentials and serves health + curriculum", async () => {
    const offlineSupabase = new SupabaseService({
      supabaseUrl: null,
      supabaseAnonKey: null,
      supabaseServiceRoleKey: null,
    });
    const app = createApp({
      enableRateLimit: true,
      supabase: offlineSupabase,
      warmAdmin: false,
    });
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      for (const path of ["/health", "/api/health"]) {
        const healthRes = await fetch(`http://127.0.0.1:${port}${path}`);
        assert.equal(healthRes.status, 200);
        if (path === "/api/health") {
          assert.equal(healthRes.headers.get("ratelimit-limit"), "120");
        }

        const healthBody = (await healthRes.json()) as {
          status: string;
          database: { reachable: boolean; latencyMs: number };
          version: string;
          timestamp: string;
        };
        assert.deepEqual(Object.keys(healthBody).sort(), [
          "database",
          "status",
          "timestamp",
          "version",
        ]);
        assert.equal(healthBody.status, "ok");
        assert.deepEqual(Object.keys(healthBody.database).sort(), [
          "latencyMs",
          "reachable",
        ]);
        assert.equal(healthBody.database.reachable, false);
        assert.equal(typeof healthBody.database.latencyMs, "number");
        assert.equal(healthBody.version, "1.0.0");
        assert.ok(Number.isFinite(Date.parse(healthBody.timestamp)));
      }

      const modulesRes = await fetch(`http://127.0.0.1:${port}/api/modules`);
      assert.equal(modulesRes.status, 200);
      assert.equal(modulesRes.headers.get("ratelimit-limit"), "300");
      const modules = (await modulesRes.json()) as unknown[];
      assert.equal(modules.length, 13);

      const adminRes = await fetch(`http://127.0.0.1:${port}/api/admin/overview`);
      assert.equal(adminRes.headers.get("ratelimit-limit"), "30");

      const lessonsRes = await fetch(`http://127.0.0.1:${port}/api/lessons`);
      assert.equal(lessonsRes.status, 200);
      const lessons = (await lessonsRes.json()) as unknown[];
      assert.equal(lessons.length, 53);
    } finally {
      server.close();
    }
  });

  it("rate-limits unauthenticated /api/admin/* in auth bucket and keeps GET /api/progress in global bucket", () => {
    const adminReq = {
      url: "/overview",
      originalUrl: "/api/admin/overview",
      method: "GET",
    } as unknown as IncomingMessage;
    assert.deepEqual(classify(adminReq, RATE_OPTIONS), {
      name: "auth",
      max: 30,
    });

    const progressGet = {
      url: "/api/progress",
      method: "GET",
    } as IncomingMessage;
    assert.deepEqual(classify(progressGet, RATE_OPTIONS), {
      name: "global",
      max: 300,
    });

    const progressPut = {
      url: "/api/progress/lesson-process-concept",
      method: "PUT",
    } as IncomingMessage;
    assert.deepEqual(classify(progressPut, RATE_OPTIONS), {
      name: "write",
      max: 60,
    });

    // CORS preflights must never consume the auth/write buckets.
    const preflight = {
      url: "/api/auth/me",
      originalUrl: "/api/auth/me",
      method: "OPTIONS",
    } as unknown as IncomingMessage;
    assert.deepEqual(classify(preflight, RATE_OPTIONS), {
      name: "global",
      max: 300,
    });
  });

  it("answers CORS preflights with cacheable headers and returns JSON 404s", async () => {
    const offlineSupabase = new SupabaseService({
      supabaseUrl: null,
      supabaseAnonKey: null,
      supabaseServiceRoleKey: null,
    });
    const app = createApp({
      enableRateLimit: true,
      supabase: offlineSupabase,
      warmAdmin: false,
    });
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const preflight = await fetch(`http://127.0.0.1:${port}/api/auth/me`, {
        method: "OPTIONS",
        headers: {
          Origin: "http://localhost:3000",
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "authorization",
        },
      });
      assert.equal(preflight.status, 204);
      assert.equal(
        preflight.headers.get("access-control-allow-origin"),
        "http://localhost:3000",
      );
      assert.equal(preflight.headers.get("access-control-max-age"), "600");

      const missing = await fetch(`http://127.0.0.1:${port}/api/definitely-missing`);
      assert.equal(missing.status, 404);
      assert.equal(missing.headers.get("content-type")?.includes("application/json"), true);
      assert.deepEqual(await missing.json(), { message: "Not found." });
    } finally {
      server.close();
    }
  });

  it("returns CORS-readable 429 responses with security headers when blocked", async () => {
    const offlineSupabase = new SupabaseService({
      supabaseUrl: null,
      supabaseAnonKey: null,
      supabaseServiceRoleKey: null,
    });
    const app = createApp({
      enableRateLimit: true,
      supabase: offlineSupabase,
      warmAdmin: false,
    });
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      let blocked: Response | null = null;
      for (let attempt = 0; attempt <= 30; attempt += 1) {
        blocked = await fetch(`http://127.0.0.1:${port}/api/admin/overview`, {
          headers: { Origin: "http://localhost:3000" },
        });
      }

      assert.ok(blocked);
      assert.equal(blocked.status, 429);
      assert.equal(
        blocked.headers.get("access-control-allow-origin"),
        "http://localhost:3000",
      );
      assert.equal(blocked.headers.get("ratelimit-limit"), "30");
      assert.ok(blocked.headers.get("retry-after"));
      // Helmet headers must survive on blocked responses too.
      assert.equal(blocked.headers.get("x-content-type-options"), "nosniff");
    } finally {
      server.close();
    }
  });
});
