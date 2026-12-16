import type { BadgeRecord, ChallengeRecord } from "../types/challenges";
import { loadCurriculumManifest } from "./curriculum-loader";

const NOW = "2026-01-01T00:00:00.000Z";
const manifest = loadCurriculumManifest();
const moduleBySlug = new Map(manifest.modules.map((m) => [m.slug, m]));

export const INITIAL_CHALLENGES: ChallengeRecord[] = manifest.challenges.map(
  (chal) => ({
    id: chal.slug,
    slug: chal.slug,
    module_id: moduleBySlug.get(chal.moduleSlug)?.id ?? chal.moduleSlug,
    lesson_id: `lesson-${chal.lessonSlug}`,
    module_slug: chal.moduleSlug,
    lesson_slug: chal.lessonSlug,
    title: chal.title,
    description: chal.description,
    type: chal.type,
    instructions: chal.instructions,
    starter_code: chal.starterCode,
    solution: chal.solution,
    test_cases: chal.testCases,
    order_index: chal.orderIndex,
    xp_points: chal.xpPoints,
    created_at: NOW,
    updated_at: NOW,
  }),
);

export const INITIAL_BADGES: BadgeRecord[] = manifest.badges.map((badge) => ({
  id: `badge-${badge.slug}`,
  slug: badge.slug,
  name: badge.name,
  description: badge.description,
  icon: badge.icon,
  criteria: badge.criteria,
  created_at: NOW,
}));
