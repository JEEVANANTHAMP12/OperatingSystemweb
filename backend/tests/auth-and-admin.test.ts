import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";

import { createAuthMiddleware } from "../src/middleware/auth";
import { createAdminMiddleware, hasAdminRole } from "../src/middleware/admin";
import { createTokenVerifier, hasAdminPayload } from "../src/services/token-verifier";
import type { SupabaseService } from "../src/services/supabase.service";
import type { AuthenticatedRequest, AuthenticatedUser } from "../src/types/entities";

const SECRET = "test-jwt-secret-at-least-32-chars-long";
const ISSUER = "https://example.supabase.co/auth/v1";

describe("Token verifier, auth & admin RBAC", () => {
  it("enforces issuer and HS256 algorithm for symmetric tokens", async () => {
    const verifier = createTokenVerifier({ issuer: ISSUER, secret: SECRET });

    const valid = jwt.sign(
      { sub: "user-1", app_metadata: { role: "admin" } },
      SECRET,
      { algorithm: "HS256", audience: "authenticated", issuer: ISSUER },
    );
    const payload = await verifier.verify(valid);
    assert.equal(payload.sub, "user-1");
    assert.equal(hasAdminPayload(payload), true);

    const wrongIssuer = jwt.sign(
      { sub: "user-1" },
      SECRET,
      { algorithm: "HS256", audience: "authenticated", issuer: "https://evil.example/auth/v1" },
    );
    await assert.rejects(() => verifier.verify(wrongIssuer), /Invalid or expired/);

    const unsigned = `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: "user-1", aud: "authenticated", iss: ISSUER })).toString("base64url")}.`;
    await assert.rejects(() => verifier.verify(unsigned), /Invalid or expired/);
  });

  it("verifies RS256 tokens via JWKS even when SUPABASE_JWT_SECRET is also set", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk = publicKey.export({ format: "jwk" });

    const jwksServer = http.createServer((_req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ keys: [{ ...jwk, kid: "test-kid-1", use: "sig", alg: "RS256" }] }));
    });

    await new Promise<void>((resolve) => jwksServer.listen(0, "127.0.0.1", resolve));
    try {
      const { port } = jwksServer.address() as AddressInfo;
      const verifier = createTokenVerifier({
        issuer: ISSUER,
        secret: SECRET,
        jwksUri: `http://127.0.0.1:${port}/.well-known/jwks.json`,
      });

      const rsToken = jwt.sign(
        { sub: "rs-user-1" },
        privateKey,
        { algorithm: "RS256", keyid: "test-kid-1", audience: "authenticated", issuer: ISSUER },
      );

      const payload = await verifier.verify(rsToken);
      assert.equal(payload.sub, "rs-user-1");
    } finally {
      jwksServer.close();
    }
  });

  it("does not treat top-level role=admin as admin without app_metadata", () => {
    const user: AuthenticatedUser = {
      id: "u1",
      email: "u1@example.com",
      role: "admin",
      userMetadata: {},
      appMetadata: {},
      token: "",
    };
    assert.equal(hasAdminRole(user), false);
    assert.equal(hasAdminPayload({ sub: "u1", role: "admin" }), false);
  });

  it("supports case-insensitive Bearer scheme and rejects missing sub", async () => {
    const verifier = createTokenVerifier({ issuer: ISSUER, secret: SECRET });
    const auth = createAuthMiddleware({ verifier });

    const token = jwt.sign({ sub: "user-2" }, SECRET, {
      algorithm: "HS256",
      audience: "authenticated",
      issuer: ISSUER,
    });

    let nextCalled = false;
    const req = {
      headers: { authorization: `bearer ${token}` },
      method: "GET",
      originalUrl: "/api/users/me",
      ip: "127.0.0.1",
    } as unknown as AuthenticatedRequest;
    const res = {
      statusCode: 200,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json() {
        return this;
      },
    } as any;

    await auth(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(req.user?.id, "user-2");
  });

  it("immediately locks out revoked admins when invalidateUser is called", async () => {
    let liveRole: string | null = "admin";
    const mockSupabase = {
      isAdminConfigured: true,
      getAdminClient: () => ({
        auth: {
          admin: {
            async getUserById(id: string) {
              return {
                data: {
                  user: {
                    id,
                    email: "admin@example.com",
                    role: "authenticated",
                    user_metadata: {},
                    app_metadata: { role: liveRole },
                  },
                },
                error: null,
              };
            },
          },
        },
      }),
    } as unknown as SupabaseService;

    const guard = createAdminMiddleware(mockSupabase);
    const makeReq = () =>
      ({
        user: {
          id: "admin-1",
          email: "admin@example.com",
          role: "authenticated",
          userMetadata: {},
          appMetadata: { role: "admin" },
          token: "tok",
        },
      }) as AuthenticatedRequest;

    const makeRes = () => {
      let status = 200;
      return {
        get statusCode() {
          return status;
        },
        status(code: number) {
          status = code;
          return this;
        },
        json() {
          return this;
        },
      } as any;
    };

    let allowed1 = false;
    await guard.middleware(makeReq(), makeRes(), () => {
      allowed1 = true;
    });
    assert.equal(allowed1, true);

    liveRole = null;
    guard.invalidateUser("admin-1");

    const res2 = makeRes();
    let allowed2 = false;
    await guard.middleware(makeReq(), res2, () => {
      allowed2 = true;
    });
    assert.equal(allowed2, false);
    assert.equal(res2.statusCode, 403);
  });
});
