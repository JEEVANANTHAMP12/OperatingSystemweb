import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { loadCurriculumManifest } from "../src/data/curriculum-loader";
import { ModulesService } from "../src/services/modules.service";
import { LessonsService } from "../src/services/lessons.service";

describe("Canonical curriculum mapping", () => {
  it("loads all 10 modules and 39 lessons mapped by MDX module slug", () => {
    const manifest = loadCurriculumManifest();
    const modules = new ModulesService().findAll();
    const lessons = new LessonsService().findAll();

    assert.equal(manifest.modules.length, 10);
    assert.equal(modules.length, 10);
    assert.equal(lessons.length, 39);

    for (const mod of modules) {
      const modLessons = new LessonsService().findAll(mod.id);
      assert.ok(
        modLessons.length > 0,
        `Module ${mod.slug} should have at least one lesson`,
      );
    }

    const processConcept = new LessonsService().findBySlug("process-concept");
    assert.equal(processConcept.module.slug, "processes-and-threads");
    assert.equal(processConcept.id, "lesson-process-concept");

    const protection = new LessonsService().findBySlug("protection");
    assert.equal(protection.module.slug, "security-and-protection");
    assert.equal(protection.id, "lesson-protection");
  });
});
