import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";

import { SupabaseAdminGuard } from "../common/guards/supabase-admin.guard";
import { SupabaseAuthGuard } from "../common/guards/supabase-auth.guard";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";
import { ModulesService } from "./modules.service";

@Controller("modules")
export class ModulesController {
  constructor(private readonly modules: ModulesService) {}

  @Get()
  findAll() {
    return this.modules.findAll();
  }

  @Get(":id")
  findOne(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.modules.findOne(id);
  }

  @Post()
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  create(@Body() dto: CreateModuleDto) {
    return this.modules.create(dto);
  }

  @Patch(":id")
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateModuleDto,
  ) {
    return this.modules.update(id, dto);
  }

  @Delete(":id")
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.modules.remove(id);
  }
}
