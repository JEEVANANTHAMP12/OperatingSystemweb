import { Controller, Get } from "@nestjs/common";

import { SupabaseService } from "./supabase/supabase.service";

@Controller("health")
export class HealthController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  check() {
    return {
      status: "ok",
      supabaseConfigured: this.supabase.isPublicConfigured,
      serviceRoleConfigured: this.supabase.isAdminConfigured,
      timestamp: new Date().toISOString(),
    };
  }
}
