import { Global, Module } from "@nestjs/common";

import { SupabaseAdminGuard } from "../common/guards/supabase-admin.guard";
import { SupabaseAuthGuard } from "../common/guards/supabase-auth.guard";
import { AuthController } from "./auth.controller";

@Global()
@Module({
  controllers: [AuthController],
  providers: [SupabaseAuthGuard, SupabaseAdminGuard],
  exports: [SupabaseAuthGuard, SupabaseAdminGuard],
})
export class AuthModule {}
