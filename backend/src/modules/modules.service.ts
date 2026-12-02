import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";

import type { ModuleRecord } from "../common/types/entities";
import type { CreateModuleDto } from "./dto/create-module.dto";
import type { UpdateModuleDto } from "./dto/update-module.dto";
import { INITIAL_MODULES } from "./modules.data";

@Injectable()
export class ModulesService {
  private readonly modules: ModuleRecord[] = INITIAL_MODULES.map((m) => ({
    ...m,
  }));

  async findAll(): Promise<ModuleRecord[]> {
    return [...this.modules].sort((a, b) => a.order - b.order);
  }

  async findOne(id: string): Promise<ModuleRecord> {
    const mod = this.modules.find((m) => m.id === id);
    if (!mod) {
      throw new NotFoundException("Module not found.");
    }
    return mod;
  }

  async findBySlug(slug: string): Promise<ModuleRecord | undefined> {
    return this.modules.find((m) => m.slug === slug);
  }

  async create(dto: CreateModuleDto): Promise<ModuleRecord> {
    const slug = dto.slug.trim();
    if (this.modules.some((m) => m.slug === slug)) {
      throw new ConflictException("A module with that slug already exists.");
    }

    const now = new Date().toISOString();
    const created: ModuleRecord = {
      id: randomUUID(),
      title: dto.title.trim(),
      slug,
      description: dto.description?.trim() ?? "",
      order: dto.order ?? 0,
      created_at: now,
      updated_at: now,
    };

    this.modules.push(created);
    return created;
  }

  async update(id: string, dto: UpdateModuleDto): Promise<ModuleRecord> {
    const mod = await this.findOne(id);

    if (dto.slug !== undefined) {
      const slug = dto.slug.trim();
      if (this.modules.some((m) => m.slug === slug && m.id !== id)) {
        throw new ConflictException("A module with that slug already exists.");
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

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const index = this.modules.findIndex((m) => m.id === id);
    if (index === -1) {
      throw new NotFoundException("Module not found.");
    }

    this.modules.splice(index, 1);
    return { id, deleted: true };
  }
}
