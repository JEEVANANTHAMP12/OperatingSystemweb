import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";

import type { ModuleRecord } from "../common/types/entities";
import { SupabaseService } from "../supabase/supabase.service";
import type { CreateModuleDto } from "./dto/create-module.dto";
import type { UpdateModuleDto } from "./dto/update-module.dto";

@Injectable()
export class ModulesService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll(): Promise<ModuleRecord[]> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("modules")
      .select("*")
      .order("order", { ascending: true });

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return (data ?? []) as ModuleRecord[];
  }

  async findOne(id: string): Promise<ModuleRecord> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("modules")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Module not found.");
    }

    return data as ModuleRecord;
  }

  async create(dto: CreateModuleDto): Promise<ModuleRecord> {
    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("modules")
      .insert({
        title: dto.title.trim(),
        slug: dto.slug.trim(),
        description: dto.description?.trim() ?? "",
        order: dto.order ?? 0,
      })
      .select("*")
      .single();

    if (error) {
      this.throwWriteError(error);
    }

    return data as ModuleRecord;
  }

  async update(id: string, dto: UpdateModuleDto): Promise<ModuleRecord> {
    const updates: Record<string, string | number> = {};

    if (dto.title !== undefined) updates.title = dto.title.trim();
    if (dto.slug !== undefined) updates.slug = dto.slug.trim();
    if (dto.description !== undefined) {
      updates.description = dto.description.trim();
    }
    if (dto.order !== undefined) updates.order = dto.order;

    if (Object.keys(updates).length === 0) {
      return this.findOne(id);
    }

    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("modules")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      this.throwWriteError(error);
    }
    if (!data) {
      throw new NotFoundException("Module not found.");
    }

    return data as ModuleRecord;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("modules")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Module not found.");
    }

    return { id, deleted: true };
  }

  private throwWriteError(error: { code?: string; message: string }): never {
    if (error.code === "23505") {
      throw new ConflictException("A module with that slug already exists.");
    }

    throw new InternalServerErrorException(error.message);
  }
}
