import { type Request, type Response } from "express";
import { SupabaseService } from "../services/supabase.service";

export function healthRoutes(supabase: SupabaseService) {
  return [
    {
      method: "get" as const,
      path: "/health",
      handler: async (_req: Request, res: Response): Promise<void> => {
        const startedAt = Date.now();
        let reachable = false;

        if (supabase.isAdminConfigured) {
          try {
            const { error } = await supabase
              .getAdminClient()
              .from("modules")
              .select("*", { count: "exact", head: true });

            reachable = !error;
          } catch {
            reachable = false;
          }
        }

        res.json({
          status: "ok",
          database: {
            reachable,
            latencyMs: Date.now() - startedAt,
          },
          version: "1.0.0",
          timestamp: new Date().toISOString(),
        });
      },
    },
  ];
}
