import { BUNDLED_CURRICULUM } from "./content-bundle.generated";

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

export function loadCurriculumManifest(): CurriculumManifest {
  return {
    modules: BUNDLED_CURRICULUM.modules as unknown as ManifestModule[],
    challenges: BUNDLED_CURRICULUM.challenges as unknown as ManifestChallenge[],
    badges: BUNDLED_CURRICULUM.badges as unknown as ManifestBadge[],
  };
}
