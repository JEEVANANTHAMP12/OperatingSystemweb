import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from "@nestjs/common";

import { CurrentUser } from "../common/decorators/current-user.decorator";
import { SupabaseAuthGuard } from "../common/guards/supabase-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { SetProgressDto } from "./dto/set-progress.dto";
import { ProgressService } from "./progress.service";

@Controller("progress")
@UseGuards(SupabaseAuthGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return {
      progress: await this.progress.list(user.id, user.token),
    };
  }

  @Put(":lessonId")
  async setCompleted(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId", new ParseUUIDPipe()) lessonId: string,
    @Body() dto: SetProgressDto,
  ) {
    return {
      progress: await this.progress.setCompleted(
        user.id,
        user.token,
        lessonId,
        dto.completed,
      ),
    };
  }
}
