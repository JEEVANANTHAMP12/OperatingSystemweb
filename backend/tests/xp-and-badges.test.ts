import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  calculateTotalXp,
  calculateLevel,
  LESSON_XP,
} from "../../frontend/lib/xp";
import { INITIAL_BADGES } from "../src/data/challenges.data";
import { LessonsService } from "../src/services/lessons.service";
import { BadgesService } from "../src/services/badges.service";

describe("XP & badge consistency", () => {
  it("uses LESSON_XP = 10 and actual challenge XP points", () => {
    assert.equal(LESSON_XP, 10);
    const totalXp = calculateTotalXp(4, 25);
    assert.equal(totalXp, 65);
    assert.equal(calculateLevel(totalXp), 1);
    assert.equal(calculateLevel(100), 2);
  });

  it("makes OS Master reachable within the 39-lesson curriculum", async () => {
    const totalLessons = new LessonsService().findAll().length;
    assert.equal(totalLessons, 39);

    const osMaster = INITIAL_BADGES.find((b) => b.slug === "os-master");
    assert.ok(osMaster);
    assert.equal(osMaster.criteria.lessons_completed, totalLessons);

    const badges = new BadgesService();
    const awarded = await badges.checkAndAwardForUser("user-1", undefined, {
      lessonsCompleted: totalLessons,
      challengesCompleted: 1,
      streak: 7,
      certificationsEarned: 1,
    });

    assert.equal(awarded.length, INITIAL_BADGES.length);
  });
});
