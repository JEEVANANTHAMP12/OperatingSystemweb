import { randomUUID } from "node:crypto";
import type { ModuleRecord } from "../types/entities";
import { INITIAL_MODULES } from "../data/modules.data";

export class ModulesService {
  private readonly modules: ModuleRecord[] = INITIAL_MODULES.map((m) => ({
    ...m,
  }));

  findAll(): ModuleRecord[] {
    return [...this.modules].sort((a, b) => a.order - b.order);
  }

  findOne(id: string): ModuleRecord {
    const mod = this.modules.find((m) => m.id === id);
    if (!mod) {
      throw new Error("Module not found.");
    }
    return mod;
  }

  findBySlug(slug: string): ModuleRecord | undefined {
    return this.modules.find((m) => m.slug === slug);
  }

  create(dto: {
    title: string;
    slug: string;
    description?: string;
    order?: number;
  }): ModuleRecord {
    const slugVal = dto.slug.trim();
    if (this.modules.some((m) => m.slug === slugVal)) {
      throw new Error("A module with that slug already exists.");
    }

    const now = new Date().toISOString();
    const created: ModuleRecord = {
      id: randomUUID(),
      title: dto.title.trim(),
      slug: slugVal,
      description: dto.description?.trim() ?? "",
      order: dto.order ?? 0,
      created_at: now,
      updated_at: now,
    };

    this.modules.push(created);
    return created;
  }

  update(
    id: string,
    dto: {
      title?: string;
      slug?: string;
      description?: string;
      order?: number;
    },
  ): ModuleRecord {
    const mod = this.findOne(id);

    if (dto.slug !== undefined) {
      const slug = dto.slug.trim();
      if (this.modules.some((m) => m.slug === slug && m.id !== id)) {
        throw new Error("A module with that slug already exists.");
      }
      mod.slug = slug;
    }

    if (dto.title !== undefined) mod.title = dto.title.trim();
    if (dto.description !== undefined) {
      mod.description = dto.description.trim();
    }
    if (dto.order !== undefined) mod.order = dto.order;

    mod.updated_at = new Date().toISOString();
    return mod;
  }

  remove(id: string): { id: string; deleted: true } {
    const index = this.modules.findIndex((m) => m.id === id);
    if (index === -1) {
      throw new Error("Module not found.");
    }

    this.modules.splice(index, 1);
    return { id, deleted: true };
  }
}
