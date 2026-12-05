import { type Request, type Response } from "express";
import { SupabaseService } from "../services/supabase.service";

export function healthRoutes(supabase: SupabaseService) {
  return [
    {
      method: "get" as const,
      path: "/health",
      handler: async (_req: Request, res: Response): Promise<void> => {
        let database: {
          configured: boolean;
          reachable: boolean;
          latencyMs: number | null;
        } = {
          configured: supabase.isAdminConfigured,
          reachable: false,
          latencyMs: null,
        };

        if (supabase.isAdminConfigured) {
          const startedAt = Date.now();
          try {
            const { error } = await supabase
              .getAdminClient()
              .from("modules")
              .select("*", { count: "exact", head: true });

            database = {
              configured: true,
              reachable: !error,
              latencyMs: Date.now() - startedAt,
            };
          } catch {
            database = {
              configured: true,
              reachable: false,
              latencyMs: Date.now() - startedAt,
            };
          }
        }

        res.json({
          status: "ok",
          supabaseConfigured: supabase.isPublicConfigured,
          serviceRoleConfigured: supabase.isAdminConfigured,
          database,
          uptimeSeconds: Math.round(process.uptime()),
          version: process.env.npm_package_version ?? "0.1.0",
          nodeVersion: process.version,
          timestamp: new Date().toISOString(),
        });
      },
    },
  ];
}
