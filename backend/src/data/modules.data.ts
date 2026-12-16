import type { ModuleRecord } from "../types/entities";
import { loadCurriculumManifest } from "./curriculum-loader";

const NOW = "2026-01-01T00:00:00.000Z";

export const INITIAL_MODULES: ModuleRecord[] =
  loadCurriculumManifest().modules.map((mod) => ({
    id: mod.id,
    title: mod.title,
    slug: mod.slug,
    description: mod.description,
    order: mod.order,
    created_at: NOW,
    updated_at: NOW,
  }));
