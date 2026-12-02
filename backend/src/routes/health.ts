import { type Request, type Response } from "express";
import { SupabaseService } from "../services/supabase.service";

export function healthRoutes(supabase: SupabaseService) {
  return [
    {
      method: "get" as const,
      path: "/health",
      handler: (_req: Request, res: Response) => {
        res.json({
          status: "ok",
          supabaseConfigured: supabase.isPublicConfigured,
          serviceRoleConfigured: supabase.isAdminConfigured,
          timestamp: new Date().toISOString(),
        });
      },
    },
  ];
}
