import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";

import {
  ChallengesService,
  evaluateChallengeAnswer,
} from "../src/services/challenges.service";
import { INITIAL_CHALLENGES } from "../src/data/challenges.data";
import { LessonsService } from "../src/services/lessons.service";
import { challengeRoutes } from "../src/routes/challenges";
import { createApp } from "../src/app";
import { SupabaseService } from "../src/services/supabase.service";

describe("Challenges service & routes", () => {
  it("ensures every seeded challenge maps to a real lesson and has a verifiable solution", () => {
    const lessons = new LessonsService();
    const slugs = new Set<string>();

    for (const chal of INITIAL_CHALLENGES) {
      assert.ok(chal.slug, "Challenge must have a slug");
      assert.ok(!slugs.has(chal.slug), `Duplicate slug: ${chal.slug}`);
      slugs.add(chal.slug);

      assert.ok(
        chal.solution && chal.solution.trim().length > 0,
        `Challenge ${chal.slug} must have a non-null solution`,
      );
      assert.ok(
        chal.lesson_slug,
        `Challenge ${chal.slug} must reference a lesson_slug`,
      );
      const lesson = lessons.findBySlug(chal.lesson_slug);
      assert.equal(lesson.module.slug, chal.module_slug);
    }
  });

  it("strips solution and test_cases from public challenge responses", async () => {
    const service = new ChallengesService();
    const publicList = await service.findPublicAll();
    assert.ok(publicList.length >= 10);

    for (const item of publicList) {
      assert.equal("solution" in item, false);
      assert.equal("test_cases" in item, false);
    }

    const byLesson = await service.findPublicByLesson("lesson-process-concept");
    assert.equal(byLesson.length, 1);
    assert.equal(byLesson[0].slug, "chal-01-process-list");
  });

  it("evaluates quiz, terminal, and code challenges accurately", async () => {
    const service = new ChallengesService();
    const term = await service.findOne("chal-01-process-list");
    assert.equal(evaluateChallengeAnswer(term, "4218"), true);
    assert.equal(evaluateChallengeAnswer(term, "1842"), false);

    const code = await service.findOne("chal-06-socket-create");
    assert.equal(evaluateChallengeAnswer(code, "af_inet"), true);
    assert.equal(evaluateChallengeAnswer(code, "AF_UNIX"), false);

    const attempt = await service.submitAttempt({
      userId: "user-1",
      challengeIdOrSlug: "chal-02-fork-concept",
      answer: "0",
      timeSpent: 12,
    });
    assert.equal(attempt.correct, true);
    assert.equal(attempt.completed, true);
    assert.equal(attempt.isNewCompletion, true);
    assert.equal(attempt.xpEarned, 10);

    const repeatAttempt = await service.submitAttempt({
      userId: "user-1",
      challengeIdOrSlug: "chal-02-fork-concept",
      answer: "0",
      timeSpent: 5,
    });
    assert.equal(repeatAttempt.isNewCompletion, false);
    assert.equal(repeatAttempt.xpEarned, 0);
    assert.equal(repeatAttempt.progress.attempts, 2);
  });

  it("returns challenge progress from GET /api/challenges/user/progress", async () => {
    const service = new ChallengesService();
    await service.submitAttempt({
      userId: "user-42",
      challengeIdOrSlug: "chal-02-fork-concept",
      answer: "0",
      timeSpent: 8,
    });

    const route = challengeRoutes(service).find(
      (r) => r.method === "get" && r.path === "/user/progress",
    );
    assert.ok(route);

    let payload: unknown = null;
    await route.handler(
      { user: { id: "user-42", token: "tok" } } as any,
      {
        json(data: unknown) {
          payload = data;
        },
        status() {
          return this;
        },
      } as any,
    );

    const progress = (payload as { progress: Array<{ challenge_id: string }> }).progress;
    assert.equal(progress.length, 1);
    assert.equal(progress[0].challenge_id, "chal-02-fork-concept");
  });

  it("serves /api/challenges/lesson/:slug without hitting /:id 404", async () => {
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
        `http://127.0.0.1:${port}/api/challenges/lesson/process-operations`,
      );
      assert.equal(res.status, 200);
      const body = (await res.json()) as Array<{ slug: string; solution?: unknown }>;
      assert.equal(body.length, 1);
      assert.equal(body[0].slug, "chal-02-fork-concept");
      assert.equal("solution" in body[0], false);
    } finally {
      server.close();
    }
  });
});
