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

const lessonsDirectory = path.join(process.cwd(), "content", "lessons");

if (!fs.existsSync(lessonsDirectory)) {
  console.error(`Lessons directory not found: ${lessonsDirectory}`);
  process.exit(1);
}

const moduleDescriptions = {
  Foundations:
    "What an operating system is, why the kernel exists, and how programs talk to hardware.",
  "Processes & Scheduling":
    "Execution contexts, context switches, and the policies that decide who runs next.",
  "Memory & Virtual Memory":
    "Virtual addresses, page tables, TLBs, and how the kernel keeps processes isolated.",
  "Storage & File Systems":
    "Inodes, directories, journals, and the durability trade-offs behind every write.",
  Concurrency:
    "Locks, semaphores, condition variables, and how deadlocks really happen.",
  "Networking & Security":
    "The kernel network stack, sockets, and the isolation boundaries that keep systems safe.",
};

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function lessonSlug(fileName) {
  return fileName.replace(/^\d+-/, "").replace(/\.mdx?$/, "");
}

function readLesson(fileName) {
  const raw = fs.readFileSync(path.join(lessonsDirectory, fileName), "utf8");
  const { data, content } = matter(raw);

  return {
    slug: typeof data.slug === "string" ? data.slug : lessonSlug(fileName),
    title: data.title ?? "Untitled lesson",
    description: data.description ?? "",
    module: data.module ?? "Foundations",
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
  .map(readLesson)
  .sort((a, b) => a.order - b.order);

if (lessons.length === 0) {
  console.error(`No MDX lessons found in ${lessonsDirectory}`);
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const moduleIds = new Map();
let moduleOrder = 0;

for (const lesson of lessons) {
  if (moduleIds.has(lesson.module)) continue;

  moduleOrder += 1;
  const moduleSlug = slugify(lesson.module);

  const { data, error } = await supabase
    .from("modules")
    .upsert(
      {
        slug: moduleSlug,
        title: lesson.module,
        description:
          moduleDescriptions[lesson.module] ??
          `Lessons covering ${lesson.module.toLowerCase()}.`,
        order: moduleOrder,
      },
      { onConflict: "slug" },
    )
    .select("id")
    .single();

  if (error) {
    console.error(`Failed to seed module "${lesson.module}":`, error.message);
    process.exit(1);
  }

  moduleIds.set(lesson.module, data.id);
}

for (const lesson of lessons) {
  const moduleId = moduleIds.get(lesson.module);

  if (!moduleId) {
    console.error(`Missing module id for "${lesson.module}"`);
    process.exit(1);
  }

  const { error } = await supabase.from("lessons").upsert(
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
  );

  if (error) {
    console.error(`Failed to seed lesson "${lesson.slug}":`, error.message);
    process.exit(1);
  }
}

console.log(
  `Seeded ${moduleIds.size} modules and ${lessons.length} lessons from ${lessonsDirectory}.`,
);
