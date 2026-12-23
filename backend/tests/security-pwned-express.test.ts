import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AddressInfo } from "node:net";

import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";

describe("Express password breach range proxy", () => {
  it("validates prefixes and proxies padded HIBP responses with bounded failure handling", async () => {
    const app = createApp({
      enableRateLimit: false,
      supabase: new SupabaseService({
        supabaseUrl: null,
        supabaseAnonKey: null,
        supabaseServiceRoleKey: null,
      }),
      warmAdmin: false,
    });
    const server = app.listen(0, "127.0.0.1");
    const originalFetch = globalThis.fetch;

    try {
      await new Promise<void>((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
      });
      const { port } = server.address() as AddressInfo;
      const baseUrl = `http://127.0.0.1:${port}`;
      const nativeFetch = originalFetch;
      const invalid = await nativeFetch(
        `${baseUrl}/api/security/pwned-range/not-a-prefix`,
      );
      assert.equal(invalid.status, 400);

      const calls: Array<{ url: string; headers: Headers }> = [];
      globalThis.fetch = (async (
        input: RequestInfo | URL,
        init?: RequestInit,
      ) => {
        calls.push({
          url: String(input),
          headers: new Headers(init?.headers),
        });
        return new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:3861493\r\n", {
          status: 200,
        });
      }) as typeof fetch;

      const success = await nativeFetch(
        `${baseUrl}/api/security/pwned-range/5baa6`,
      );
      assert.equal(success.status, 200);
      assert.equal(success.headers.get("cache-control"), "public, max-age=86400");
      assert.match(await success.text(), /1E4C9B93F3F0682250B6CF8331B7EE68FD8/);
      assert.equal(calls.length, 1);
      assert.equal(
        calls[0]?.url,
        "https://api.pwnedpasswords.com/range/5BAA6",
      );
      assert.equal(calls[0]?.headers.get("add-padding"), "true");

      globalThis.fetch = (async () =>
        new Response("upstream unavailable", { status: 429 })) as typeof fetch;
      const upstreamFailure = await nativeFetch(
        `${baseUrl}/api/security/pwned-range/5baa6`,
      );
      assert.equal(upstreamFailure.status, 502);

      globalThis.fetch = (async () => {
        throw new Error("network down");
      }) as typeof fetch;
      const networkFailure = await nativeFetch(
        `${baseUrl}/api/security/pwned-range/5baa6`,
      );
      assert.equal(networkFailure.status, 503);
    } finally {
      globalThis.fetch = originalFetch;
      server.closeAllConnections();
      if (server.listening) {
        server.close();
      }
      server.unref();
    }
  });
});
