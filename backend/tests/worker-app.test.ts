import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import {
  createAppsScriptSender,
  createResendSender,
  EmailService,
} from "../src/services/email.service";
import { ServiceRoleConfigurationError } from "../src/services/supabase.service";
import { INITIAL_CHALLENGES } from "../src/data/challenges.data";
import { createWorkerApp } from "../src/worker/app";
import {
  createWorkerServices,
  resolveWorkerConfig,
  type WorkerEnv,
} from "../src/worker/context";

const JWT_SECRET = "worker-test-secret-at-least-32-chars-long";
const SUPABASE_URL = "https://example.supabase.co";

function makeTestEnv(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  return {
    ENVIRONMENT: "production",
    FORCE_HTTPS: "true",
    APP_URL: "https://operatingsystemlearn.vercel.app",
    CORS_ORIGINS: "https://operatingsystemlearn.vercel.app",
    API_PUBLIC_HOSTS: "api.example.com",
    EMAIL_FROM_NAME: "OS.learn",
    RATE_LIMIT_ENABLED: "true",
    RATE_LIMIT_WINDOW_MS: "60000",
    RATE_LIMIT_GLOBAL: "300",
    RATE_LIMIT_AUTH: "30",
    RATE_LIMIT_WRITE: "60",
    RATE_LIMIT_HEALTH: "120",
    CF_VERSION_METADATA: { id: "ver-abc12345", tag: "", timestamp: "2026-12-21T00:00:00Z" },
    SUPABASE_URL,
    SUPABASE_JWT_SECRET: JWT_SECRET,
    ...overrides,
  } as WorkerEnv;
}

function makeTestApp(envOverrides: Partial<WorkerEnv> = {}) {
  const env = makeTestEnv(envOverrides);
  const services = createWorkerServices(resolveWorkerConfig(env));
  const app = createWorkerApp({ resolveServices: () => services });
  return { app, env, services };
}

describe("Cloudflare Worker Hono app", () => {
  it("serves health, bundled modules, lessons, and JSON 404 without node:fs", async () => {
    const { app, env } = makeTestApp();

    const healthRes = await app.request("https://os-learn-api.workers.dev/api/health", {}, env);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(healthRes.headers.get("cross-origin-resource-policy"), "cross-origin");
    assert.ok(healthRes.headers.get("x-request-id"));
    assert.equal(healthRes.headers.get("ratelimit-limit"), "120");
    const health = (await healthRes.json()) as { status: string; version: string };
    assert.equal(health.status, "ok");
    assert.equal(health.version, "1.0.0");

    const rootHealthRes = await app.request("https://os-learn-api.workers.dev/health", {}, env);
    assert.equal(rootHealthRes.status, 200);
    assert.equal(rootHealthRes.headers.get("ratelimit-limit"), "120");

    const modulesRes = await app.request("https://os-learn-api.workers.dev/api/modules", {}, env);
    assert.equal(modulesRes.status, 200);
    const modules = (await modulesRes.json()) as unknown[];
    assert.equal(modules.length, 13);

    const lessonsRes = await app.request("https://os-learn-api.workers.dev/api/lessons", {}, env);
    assert.equal(lessonsRes.status, 200);
    const lessons = (await lessonsRes.json()) as unknown[];
    assert.equal(lessons.length, 53);

    const lessonRes = await app.request(
      "https://os-learn-api.workers.dev/api/lessons/process-concept",
      {},
      env,
    );
    assert.equal(lessonRes.status, 200);
    const lesson = (await lessonRes.json()) as { id: string; module: { slug: string } };
    assert.equal(lesson.id, "lesson-process-concept");
    assert.equal(lesson.module.slug, "processes-and-threads");

    const missingRes = await app.request("https://os-learn-api.workers.dev/api/does-not-exist", {}, env);
    assert.equal(missingRes.status, 404);
    assert.deepEqual(await missingRes.json(), { message: "Not found." });
  });

  it("enforces bearer-only CORS and keeps CORS headers on 429 rate-limit responses", async () => {
    const { app, env } = makeTestApp({ RATE_LIMIT_GLOBAL: "1" });
    const origin = "https://operatingsystemlearn.vercel.app";

    const preflight = await app.request(
      "https://os-learn-api.workers.dev/api/modules",
      {
        method: "OPTIONS",
        headers: {
          Origin: origin,
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "Authorization",
        },
      },
      env,
    );
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
    assert.equal(preflight.headers.get("access-control-allow-credentials"), null);
    assert.equal(preflight.headers.get("access-control-max-age"), "600");

    const first = await app.request(
      "https://os-learn-api.workers.dev/api/modules",
      { headers: { Origin: origin } },
      env,
    );
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("ratelimit-remaining"), "0");

    const blocked = await app.request(
      "https://os-learn-api.workers.dev/api/modules",
      { headers: { Origin: origin } },
      env,
    );
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get("access-control-allow-origin"), origin);
    assert.ok(blocked.headers.get("retry-after"));
    assert.equal(blocked.headers.get("ratelimit-limit"), "1");
  });

  it("enforces HTTPS redirects on allowed hosts, 426 otherwise, and exempts health & loopback", async () => {
    const { app, env } = makeTestApp();

    const healthHttp = await app.request("http://api.example.com/api/health", {}, env);
    assert.equal(healthHttp.status, 200);

    const localHttp = await app.request("http://localhost:8787/api/modules", {}, env);
    assert.equal(localHttp.status, 200);

    const localCfHttp = await app.request(
      "http://127.0.0.1:8788/api/modules",
      { headers: { "cf-connecting-ip": "127.0.0.1" } },
      env,
    );
    assert.equal(localCfHttp.status, 200);

    const spoofedLocalHttp = await app.request(
      "http://127.0.0.1:8788/api/modules",
      { headers: { "cf-connecting-ip": "203.0.113.10" } },
      env,
    );
    assert.equal(spoofedLocalHttp.status, 426);

    const redirectRes = await app.request("http://api.example.com/api/modules?x=1", {}, env);
    assert.equal(redirectRes.status, 301);
    assert.equal(redirectRes.headers.get("location"), "https://api.example.com/api/modules?x=1");

    const evilRes = await app.request("http://evil.example/api/modules", {}, env);
    assert.equal(evilRes.status, 426);
  });

  it("verifies HS256 auth and admin RBAC, rejects oversized bodies, and sets cookie consent", async () => {
    const { app, env } = makeTestApp();

    const unauth = await app.request("https://os-learn-api.workers.dev/api/auth/me", {}, env);
    assert.equal(unauth.status, 401);

    const learnerToken = jwt.sign(
      { sub: "user-1", email: "learner@example.com", app_metadata: { role: "learner" } },
      JWT_SECRET,
      { algorithm: "HS256", audience: "authenticated", issuer: `${SUPABASE_URL}/auth/v1` },
    );
    const meRes = await app.request(
      "https://os-learn-api.workers.dev/api/auth/me",
      { headers: { Authorization: `Bearer ${learnerToken}` } },
      env,
    );
    assert.equal(meRes.status, 200);
    const me = (await meRes.json()) as { user: { id: string } };
    assert.equal(me.user.id, "user-1");

    const nonAdminRes = await app.request(
      "https://os-learn-api.workers.dev/api/admin/overview",
      { headers: { Authorization: `Bearer ${learnerToken}` } },
      env,
    );
    assert.equal(nonAdminRes.status, 403);

    const adminToken = jwt.sign(
      { sub: "admin-1", email: "admin@example.com", app_metadata: { role: "admin" } },
      JWT_SECRET,
      { algorithm: "HS256", audience: "authenticated", issuer: `${SUPABASE_URL}/auth/v1` },
    );
    // In production without service-role configured, admin guard fails closed (503).
    const failClosedRes = await app.request(
      "https://os-learn-api.workers.dev/api/admin/system",
      { headers: { Authorization: `Bearer ${adminToken}` } },
      env,
    );
    assert.equal(failClosedRes.status, 503);

    const devApp = makeTestApp({ ENVIRONMENT: "development" });
    const adminRes = await devApp.app.request(
      "https://os-learn-api.workers.dev/api/admin/system?search=secret@example.com",
      { headers: { Authorization: `Bearer ${adminToken}` } },
      devApp.env,
    );
    assert.equal(adminRes.status, 200);
    const sys = (await adminRes.json()) as {
      build: { source: string; commitShort: string | null };
      logs: { entries: Array<{ path: string }> };
    };
    assert.equal(sys.build.source, "cloudflare");
    assert.equal(sys.build.commitShort, "ver-abc");
    assert.equal(
      devApp.services.requestLogs.list(5).some((entry) => entry.path.includes("?")),
      false,
    );

    const consentRes = await app.request(
      "https://os-learn-api.workers.dev/api/privacy/cookie-consent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: "visitor-12345678",
          essential: true,
          preferences: true,
          analytics: false,
          action: "custom",
        }),
      },
      env,
    );
    assert.equal(consentRes.status, 503);
    assert.equal(consentRes.headers.get("set-cookie"), null);

    const hugePayload = JSON.stringify({ padding: "a".repeat(260 * 1024) });
    const hugeRes = await app.request(
      "https://os-learn-api.workers.dev/api/privacy/cookie-consent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: hugePayload,
      },
      env,
    );
    assert.equal(hugeRes.status, 413);
  });

  it("returns 503 for progress and challenge writes when server-side database access is unavailable", async () => {
    const { app, env, services } = makeTestApp();
    services.progress.setCompleted = async () => {
      throw new ServiceRoleConfigurationError();
    };
    services.challenges.submitAttempt = async () => {
      throw new ServiceRoleConfigurationError();
    };

    const learnerToken = jwt.sign(
      { sub: "user-1", email: "learner@example.com", app_metadata: { role: "learner" } },
      JWT_SECRET,
      { algorithm: "HS256", audience: "authenticated", issuer: `${SUPABASE_URL}/auth/v1` },
    );
    const headers = {
      Authorization: `Bearer ${learnerToken}`,
      "Content-Type": "application/json",
    };
    const progressRes = await app.request(
      "https://os-learn-api.workers.dev/api/progress/lesson-process-concept",
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ completed: true }),
      },
      env,
    );
    assert.equal(progressRes.status, 503);

    const challenge = INITIAL_CHALLENGES[0];
    assert.ok(challenge);
    const challengeRes = await app.request(
      `https://os-learn-api.workers.dev/api/challenges/${challenge.slug}/attempt`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ answer: "answer", timeSpent: 5 }),
      },
      env,
    );
    assert.equal(challengeRes.status, 503);

    // Exhaust the tighter per-user/per-challenge brute-force limit (10/min).
    let lastStatus = 0;
    let lastRetryAfter: string | null = null;
    for (let i = 0; i < 10; i += 1) {
      const res = await app.request(
        `https://os-learn-api.workers.dev/api/challenges/${challenge.slug}/attempt`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ answer: "wrong", timeSpent: 1 }),
        },
        env,
      );
      lastStatus = res.status;
      lastRetryAfter = res.headers.get("retry-after");
    }
    assert.equal(lastStatus, 429);
    assert.ok(lastRetryAfter);
  });

  it("supports optional graceful EmailService and Resend HTTP adapter", async () => {
    const disabled = new EmailService();
    assert.equal(disabled.isConfigured, false);
    await disabled.sendWelcomeEmail({ to: "a@example.com", name: "Ada" });

    const calls: Array<{ url: string; init: RequestInit }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init: init ?? {} });
      return new Response(JSON.stringify({ id: "mail-1" }), { status: 200 });
    }) as typeof fetch;

    try {
      const resend = createResendSender({
        apiKey: "re_test_key",
        fromEmail: "noreply@example.com",
        fromName: "OS.learn",
      });
      await resend({
        to: "ada@example.com",
        subject: "Hello",
        text: "World",
        html: "<p>World</p>",
      });
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://api.resend.com/emails");
      assert.equal(calls[0].init.method, "POST");
      const headers = calls[0].init.headers as Record<string, string>;
      assert.equal(headers.Authorization, "Bearer re_test_key");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("supports Google Apps Script webhook sender and verify check", async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
      });
      return new Response(JSON.stringify({ ok: true, remainingDailyQuota: 99 }), {
        status: 200,
      });
    }) as typeof fetch;

    try {
      const adapter = createAppsScriptSender({
        url: "https://script.google.com/macros/s/test/exec",
        secret: "shared-secret-value",
        fromName: "OS.learn",
      });

      await adapter.verify();
      await adapter.sender({
        to: "ada@example.com",
        subject: "Welcome",
        text: "Hello Ada",
        html: "<p>Hello Ada</p>",
      });

      assert.equal(calls.length, 2);
      assert.equal(calls[0].body.action, "verify");
      assert.equal(calls[0].body.secret, "shared-secret-value");
      assert.equal(calls[1].body.to, "ada@example.com");
      assert.equal(calls[1].body.fromName, "OS.learn");

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
          status: 200,
        })) as typeof fetch;
      await assert.rejects(() => adapter.verify(), /Unauthorized/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("enforces Cloudflare native ratelimit bindings and sets Permissions-Policy + private Cache-Control", async () => {
    let calls = 0;
    const mockLimiter = {
      async limit() {
        calls += 1;
        return { success: calls <= 1 };
      },
    } as unknown as RateLimit;

    const { app, env } = makeTestApp({ RL_GLOBAL: mockLimiter, RL_AUTH: mockLimiter });
    const origin = "https://operatingsystemlearn.vercel.app";

    const ok = await app.request(
      "https://os-learn-api.workers.dev/api/modules",
      { headers: { Origin: origin } },
      env,
    );
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");

    const blocked = await app.request(
      "https://os-learn-api.workers.dev/api/modules",
      { headers: { Origin: origin } },
      env,
    );
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get("access-control-allow-origin"), origin);
    assert.equal(blocked.headers.get("retry-after"), "60");

    const authBlocked = await app.request("https://os-learn-api.workers.dev/api/auth/me", {}, env);
    assert.equal(authBlocked.status, 429);
    assert.equal(authBlocked.headers.get("cache-control"), "no-store");
  });

  it("proxies k-anonymity HIBP prefixes with Add-Padding, validates input, and handles upstream failure", async () => {
    const { app, env } = makeTestApp();

    const invalidRes = await app.request(
      "https://os-learn-api.workers.dev/api/security/pwned-range/zzzz",
      {},
      env,
    );
    assert.equal(invalidRes.status, 400);

    const calls: Array<{ url: string; headers: Headers }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), headers: new Headers(init?.headers) });
      return new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:3861493\r\n", {
        status: 200,
      });
    }) as typeof fetch;

    try {
      const okRes = await app.request(
        "https://os-learn-api.workers.dev/api/security/pwned-range/5baa6",
        {},
        env,
      );
      assert.equal(okRes.status, 200);
      assert.equal(okRes.headers.get("cache-control"), "public, max-age=86400");
      assert.equal(okRes.headers.get("ratelimit-limit"), "30");
      assert.match(await okRes.text(), /1E4C9B93F3F0682250B6CF8331B7EE68FD8:3861493/);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://api.pwnedpasswords.com/range/5BAA6");
      assert.equal(calls[0].headers.get("add-padding"), "true");

      globalThis.fetch = (async () => new Response("rate limited", { status: 429 })) as typeof fetch;
      const upstreamErr = await app.request(
        "https://os-learn-api.workers.dev/api/security/pwned-range/5baa6",
        {},
        env,
      );
      assert.equal(upstreamErr.status, 502);

      globalThis.fetch = (async () => {
        throw new Error("network down");
      }) as typeof fetch;
      const fetchFail = await app.request(
        "https://os-learn-api.workers.dev/api/security/pwned-range/5baa6",
        {},
        env,
      );
      assert.equal(fetchFail.status, 503);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
