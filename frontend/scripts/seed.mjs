import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { createClient } from "@supabase/supabase-js";

const url =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Missing Supabase credentials. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
  );
  process.exit(1);
}

const contentDirectory = path.join(process.cwd(), "content");
const lessonsDirectory = path.join(contentDirectory, "lessons");
const manifestPath = path.join(contentDirectory, "curriculum.json");
const privateManifestPath = path.resolve(
  process.cwd(),
  "../backend/src/data/challenges-manifest.json",
);

if (!fs.existsSync(lessonsDirectory)) {
  console.error(`Lessons directory not found: ${lessonsDirectory}`);
  process.exit(1);
}

if (!fs.existsSync(manifestPath)) {
  console.error(`Curriculum manifest not found: ${manifestPath}`);
  process.exit(1);
}

if (!fs.existsSync(privateManifestPath)) {
  console.error(`Challenges manifest not found: ${privateManifestPath}`);
  process.exit(1);
}

const manifest = {
  ...JSON.parse(fs.readFileSync(manifestPath, "utf8")),
  ...JSON.parse(fs.readFileSync(privateManifestPath, "utf8")),
};

function lessonSlug(fileName) {
  return fileName
    .replace(/^\d+-\d+-/, "")
    .replace(/^\d+-/, "")
    .replace(/\.mdx?$/, "");
}

function readLesson(fileName) {
  const raw = fs.readFileSync(path.join(lessonsDirectory, fileName), "utf8");
  const { data, content } = matter(raw);

  return {
    slug: typeof data.slug === "string" ? data.slug : lessonSlug(fileName),
    title: data.title ?? "Untitled lesson",
    description: data.description ?? "",
    moduleSlug: data.moduleSlug ?? data.module ?? "introduction-to-operating-systems",
    order: typeof data.order === "number" ? data.order : 0,
    duration: data.duration ?? "10 min",
    level: data.level ?? "Beginner",
    content,
  };
}

const lessons = fs
  .readdirSync(lessonsDirectory)
  .filter((file) => /\.mdx?$/.test(file))
  .sort()
  .map(readLesson);

if (lessons.length === 0) {
  console.error(`No MDX lessons found in ${lessonsDirectory}`);
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const moduleIdsBySlug = new Map();

for (const mod of manifest.modules) {
  const { data, error } = await supabase
    .from("modules")
    .upsert(
      {
        slug: mod.slug,
        title: mod.title,
        description: mod.description,
        order: mod.order,
      },
      { onConflict: "slug" },
    )
    .select("id")
    .single();

  if (error) {
    console.error(`Failed to seed module "${mod.slug}":`, error.message);
    process.exit(1);
  }

  moduleIdsBySlug.set(mod.slug, data.id);
}

const lessonIdsBySlug = new Map();

for (const lesson of lessons) {
  const moduleId = moduleIdsBySlug.get(lesson.moduleSlug);

  if (!moduleId) {
    console.error(
      `Missing module for slug "${lesson.moduleSlug}" (lesson "${lesson.slug}")`,
    );
    process.exit(1);
  }

  const { data, error } = await supabase
    .from("lessons")
    .upsert(
      {
        module_id: moduleId,
        slug: lesson.slug,
        title: lesson.title,
        description: lesson.description,
        content: lesson.content,
        duration: lesson.duration,
        level: lesson.level,
        order: lesson.order,
      },
      { onConflict: "slug" },
    )
    .select("id")
    .single();

  if (error) {
    console.error(`Failed to seed lesson "${lesson.slug}":`, error.message);
    process.exit(1);
  }

  lessonIdsBySlug.set(lesson.slug, data.id);
}

let seededChallenges = 0;
for (const challenge of manifest.challenges ?? []) {
  const moduleId = moduleIdsBySlug.get(challenge.moduleSlug) ?? null;
  const lessonId = challenge.lessonSlug
    ? lessonIdsBySlug.get(challenge.lessonSlug) ?? null
    : null;

  if (!moduleId) {
    console.error(
      `Missing module "${challenge.moduleSlug}" for challenge "${challenge.slug}"`,
    );
    process.exit(1);
  }
  if (challenge.lessonSlug && !lessonId) {
    console.error(
      `Missing lesson "${challenge.lessonSlug}" for challenge "${challenge.slug}"`,
    );
    process.exit(1);
  }

  const { error } = await supabase.from("challenges").upsert(
    {
      slug: challenge.slug,
      module_id: moduleId,
      lesson_id: lessonId,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      instructions: challenge.instructions,
      starter_code: challenge.starterCode ?? null,
      solution: challenge.solution ?? null,
      test_cases: challenge.testCases ?? [],
      order_index: challenge.orderIndex ?? 0,
      xp_points: challenge.xpPoints ?? 10,
    },
    { onConflict: "slug" },
  );

  if (error) {
    console.error(
      `Failed to seed challenge "${challenge.slug}":`,
      error.message,
    );
    process.exit(1);
  }

  seededChallenges += 1;
}

let seededBadges = 0;
for (const badge of manifest.badges ?? []) {
  const { error } = await supabase.from("badges").upsert(
    {
      slug: badge.slug,
      name: badge.name,
      description: badge.description,
      icon: badge.icon,
      criteria: badge.criteria ?? {},
    },
    { onConflict: "slug" },
  );

  if (error) {
    console.error(`Failed to seed badge "${badge.slug}":`, error.message);
    process.exit(1);
  }

  seededBadges += 1;
}

console.log(
  `Seeded ${moduleIdsBySlug.size} modules, ${lessons.length} lessons, ${seededChallenges} challenges, and ${seededBadges} badges from ${contentDirectory}.`,
);
