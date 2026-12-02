import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { SupabaseAdminGuard } from "../common/guards/supabase-admin.guard";
import { SupabaseAuthGuard } from "../common/guards/supabase-auth.guard";
import { CreateLessonDto } from "./dto/create-lesson.dto";
import { ListLessonsQueryDto } from "./dto/list-lessons-query.dto";
import { UpdateLessonDto } from "./dto/update-lesson.dto";
import { LessonsService } from "./lessons.service";

@Controller("lessons")
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  @Get()
  findAll(@Query() query: ListLessonsQueryDto) {
    return this.lessons.findAll(query);
  }

  @Get(":slug")
  findBySlug(@Param("slug") slug: string) {
    return this.lessons.findBySlug(slug);
  }

  @Post()
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  create(@Body() dto: CreateLessonDto) {
    return this.lessons.create(dto);
  }

  @Patch(":id")
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.lessons.update(id, dto);
  }

  @Delete(":id")
  @UseGuards(SupabaseAuthGuard, SupabaseAdminGuard)
  remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.lessons.remove(id);
  }
}
