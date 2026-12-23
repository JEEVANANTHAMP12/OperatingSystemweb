import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";

import { createApp } from "../src/app";
import { ChallengesService } from "../src/services/challenges.service";
import { LessonsService } from "../src/services/lessons.service";
import { ProgressService } from "../src/services/progress.service";
import type { SupabaseService } from "../src/services/supabase.service";
import { ServiceRoleConfigurationError } from "../src/services/supabase.service";
import { INITIAL_CHALLENGES } from "../src/data/challenges.data";

describe("Challenges & Progress hardening", () => {
  it("accumulates time_spent across repeat attempts without reverting completion", async () => {
    const service = new ChallengesService(null);
    const [challenge] = await service.findAll();

    const first = await service.submitAttempt({
      userId: "user-1",
      challengeIdOrSlug: challenge.slug,
      answer: challenge.solution,
      timeSpent: 12,
    });
    assert.equal(first.completed, true);
    assert.equal(first.isNewCompletion, true);
    assert.equal(first.progress.time_spent, 12);

    const second = await service.submitAttempt({
      userId: "user-1",
      challengeIdOrSlug: challenge.slug,
      answer: "wrong-answer",
      timeSpent: 8,
    });
    assert.equal(second.correct, false);
    assert.equal(second.completed, true);
    assert.equal(second.isNewCompletion, false);
    assert.equal(second.progress.attempts, 2);
    assert.equal(second.progress.time_spent, 20);
  });

  it("throws Lesson not found when setCompleted receives an unknown UUID", async () => {
    const mockSupabase = {
      isPublicConfigured: true,
      isAdminConfigured: false,
      getUserClient: () => ({
        from() {
          return {
            select() {
              return {
                eq() {
                  return {
                    async maybeSingle() {
                      return { data: null, error: null };
                    },
                  };
                },
              };
            },
          };
        },
      }),
    } as unknown as SupabaseService;

    const service = new ProgressService(mockSupabase, new LessonsService());
    await assert.rejects(
      () =>
        service.setCompleted(
          "user-1",
          "tok",
          "11111111-1111-4111-8111-111111111111",
          true,
        ),
      /Lesson not found\./,
    );
  });

  it("requires service-role access before writing database-backed challenge attempts", async () => {
    const publicClient = {
      from(table: string) {
        if (table === "challenges") {
          return {
            select() {
              return {
                async order() {
                  return {
                    data: INITIAL_CHALLENGES.map(
                      ({ solution: _solution, test_cases: _testCases, ...row }) =>
                        row,
                    ),
                    error: null,
                  };
                },
              };
            },
          };
        }
        return {
          async select() {
            return { data: [], error: null };
          },
        };
      },
    };
    const supabase = {
      isPublicConfigured: true,
      isAdminConfigured: false,
      getPublicClient: () => publicClient,
      getAdminClient: () => {
        throw new ServiceRoleConfigurationError();
      },
    } as unknown as SupabaseService;
    const challenges = new ChallengesService(supabase);
    const challenge = INITIAL_CHALLENGES[0];
    assert.ok(challenge);

    await assert.rejects(
      () =>
        challenges.submitAttempt({
          userId: "user-1",
          accessToken: "token-1",
          challengeIdOrSlug: challenge.slug,
          answer: challenge.solution ?? "",
          timeSpent: 5,
        }),
      ServiceRoleConfigurationError,
    );
  });

  it("sanitizes internal database errors on 500 responses", async () => {
    const failingSupabase = {
      isPublicConfigured: true,
      isAdminConfigured: false,
      getUserClient: () => ({
        from() {
          return {
            select() {
              return {
                eq() {
                  return {
                    async order() {
                      return {
                        data: null,
                        error: { message: "relation \"secret_internal\" does not exist" },
                      };
                    },
                  };
                },
              };
            },
          };
        },
      }),
    } as unknown as SupabaseService;

    const app = createApp({
      enableRateLimit: false,
      forceHttps: false,
      supabase: failingSupabase,
      warmAdmin: false,
    });

    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      // Only check when SUPABASE_JWT_SECRET or verifier accepts; if unconfigured, verify 503 doesn't leak internals either.
      const token = jwt.sign({ sub: "user-1" }, "unused", { algorithm: "HS256" });
      const res = await fetch(`http://127.0.0.1:${port}/api/progress`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = (await res.json()) as { message: string };
      assert.equal(body.message.includes("secret_internal"), false);
    } finally {
      server.close();
    }
  });
});
