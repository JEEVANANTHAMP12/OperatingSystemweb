import type { ModuleRecord } from "../types/entities";
import { INITIAL_MODULES } from "../data/modules.data";

export class ModulesService {
  private readonly modules: ModuleRecord[] = INITIAL_MODULES.map((m) => ({
    ...m,
  }));

  findAll(): ModuleRecord[] {
    return [...this.modules].sort((a, b) => a.order - b.order);
  }

  findOne(idOrSlug: string): ModuleRecord {
    const mod = this.modules.find(
      (m) => m.id === idOrSlug || m.slug === idOrSlug,
    );
    if (!mod) {
      throw new Error("Module not found.");
    }
    return mod;
  }

  findBySlug(slug: string): ModuleRecord | undefined {
    return this.modules.find((m) => m.slug === slug);
  }
}
