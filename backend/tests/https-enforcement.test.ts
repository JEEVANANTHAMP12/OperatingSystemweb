import { describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";

type RawResponse = {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
};

function request(
  port: number,
  options: {
    method?: string;
    path: string;
    headers?: Record<string, string>;
  },
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method: options.method ?? "GET",
        path: options.path,
        headers: options.headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

function createTestApp() {
  const offlineSupabase = new SupabaseService({
    supabaseUrl: null,
    supabaseAnonKey: null,
    supabaseServiceRoleKey: null,
  });
  return createApp({
    enableRateLimit: false,
    forceHttps: true,
    allowedHosts: ["os-learn-api.onrender.com"],
    trustProxy: true,
    supabase: offlineSupabase,
    warmAdmin: false,
  });
}

describe("HTTPS enforcement middleware", () => {
  it("redirects non-loopback HTTP GET requests with 301 and preserves host/query", async () => {
    const server = createTestApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const res = await request(port, {
        path: "/api/modules?track=core",
        headers: {
          host: `127.0.0.1:${port}`,
          "x-forwarded-host": "os-learn-api.onrender.com",
          "x-forwarded-proto": "http",
        },
      });

      assert.equal(res.status, 301);
      assert.equal(
        res.headers.location,
        "https://os-learn-api.onrender.com/api/modules?track=core",
      );
    } finally {
      server.close();
    }
  });

  it("rejects non-loopback HTTP mutating requests with 426", async () => {
    const server = createTestApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const res = await request(port, {
        method: "POST",
        path: "/api/challenges/demo/attempt",
        headers: {
          host: "os-learn-api.onrender.com",
          "x-forwarded-proto": "http",
        },
      });

      assert.equal(res.status, 426);
      assert.equal(res.headers.upgrade, "TLS/1.2");
      assert.deepEqual(JSON.parse(res.body), { message: "HTTPS is required." });
    } finally {
      server.close();
    }
  });

  it("allows requests arriving with X-Forwarded-Proto: https", async () => {
    const server = createTestApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const res = await request(port, {
        path: "/api/modules",
        headers: {
          "x-forwarded-host": "os-learn-api.onrender.com",
          "x-forwarded-proto": "https",
        },
      });

      assert.equal(res.status, 200);
    } finally {
      server.close();
    }
  });

  it("exempts loopback hosts and health check endpoints over HTTP", async () => {
    const server = createTestApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const localRes = await request(port, {
        path: "/api/modules",
        headers: { host: `localhost:${port}` },
      });
      assert.equal(localRes.status, 200);

      const healthRes = await request(port, {
        path: "/api/health",
        headers: {
          host: "os-learn-api.onrender.com",
          "x-forwarded-proto": "http",
        },
      });
      assert.equal(healthRes.status, 200);
    } finally {
      server.close();
    }
  });

  it("rejects malformed or untrusted host headers instead of redirecting", async () => {
    const server = createTestApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;

      const malformed = await request(port, {
        path: "/api/modules",
        headers: {
          "x-forwarded-host": "user@evil.com",
          "x-forwarded-proto": "http",
        },
      });
      assert.equal(malformed.status, 426);
      assert.equal(malformed.headers.location, undefined);

      const untrusted = await request(port, {
        path: "/api/modules",
        headers: {
          "x-forwarded-host": "evil.com",
          "x-forwarded-proto": "http",
        },
      });
      assert.equal(untrusted.status, 426);
      assert.equal(untrusted.headers.location, undefined);

      const spoofedLocalhost = await request(port, {
        path: "/api/modules",
        headers: {
          "x-forwarded-host": "localhost",
          "x-forwarded-for": "203.0.113.10",
          "x-forwarded-proto": "http",
        },
      });
      assert.equal(spoofedLocalhost.status, 426);
      assert.equal(spoofedLocalhost.headers.location, undefined);
    } finally {
      server.close();
    }
  });
});
