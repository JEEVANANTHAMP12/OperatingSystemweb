import * as fs from "node:fs";
import * as path from "node:path";

export type ManifestModule = {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
};

export type ManifestChallenge = {
  slug: string;
  moduleSlug: string;
  lessonSlug: string;
  title: string;
  description: string;
  type: "terminal" | "code" | "quiz" | "simulation";
  instructions: string;
  starterCode: string | null;
  solution: string;
  testCases: unknown[];
  orderIndex: number;
  xpPoints: number;
};

export type ManifestBadge = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  criteria: Record<string, unknown>;
};

export type CurriculumManifest = {
  modules: ManifestModule[];
  challenges: ManifestChallenge[];
  badges: ManifestBadge[];
};

export function resolveFrontendContentDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "../frontend/content"),
    path.resolve(process.cwd(), "frontend/content"),
    path.resolve(__dirname, "../../frontend/content"),
    path.resolve(__dirname, "../../../frontend/content"),
    path.resolve(__dirname, "../../../../frontend/content"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
}

export function loadCurriculumManifest(): CurriculumManifest {
  const contentDir = resolveFrontendContentDir();
  if (!contentDir) {
    throw new Error("Could not locate frontend/content/curriculum.json.");
  }
  const manifestPath = path.join(contentDir, "curriculum.json");
  return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as CurriculumManifest;
}
