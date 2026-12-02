import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health.controller";
import { LessonsModule } from "./lessons/lessons.module";
import { ModulesModule } from "./modules/modules.module";
import { ProgressModule } from "./progress/progress.module";
import { SupabaseModule } from "./supabase/supabase.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: [".env"],
    }),
    SupabaseModule,
    AuthModule,
    UsersModule,
    ModulesModule,
    LessonsModule,
    ProgressModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
