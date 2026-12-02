import { Controller, Get, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../common/decorators/current-user.decorator";
import { SupabaseAuthGuard } from "../common/guards/supabase-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-user";

@Controller("auth")
@UseGuards(SupabaseAuthGuard)
export class AuthController {
  @Get("me")
  me(@CurrentUser() user: AuthenticatedUser) {
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        userMetadata: user.userMetadata,
        appMetadata: user.appMetadata,
      },
    };
  }
}
