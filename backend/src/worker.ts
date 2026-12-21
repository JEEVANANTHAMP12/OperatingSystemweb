import { logger } from "./lib/logger";
import { createWorkerApp } from "./worker/app";
import { getIsolateServices, type WorkerEnv } from "./worker/context";

const app = createWorkerApp();

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    return app.fetch(request, env as WorkerEnv, ctx);
  },

  /**
   * Twice-weekly lightweight Supabase query so free-tier Supabase projects do
   * not pause after 7 days of inactivity.
   */
  async scheduled(
    controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    const task = (async () => {
      const { supabase } = getIsolateServices(env as WorkerEnv);
      if (!supabase.isAdminConfigured) {
        logger.info("worker.cron_keepalive_skipped", {
          cron: controller.cron,
          reason: "supabase_admin_not_configured",
        });
        return;
      }

      const startedAt = Date.now();
      const { error } = await supabase
        .getAdminClient()
        .from("modules")
        .select("*", { count: "exact", head: true });

      if (error) {
        logger.error("worker.cron_keepalive_failed", {
          cron: controller.cron,
          latencyMs: Date.now() - startedAt,
          error: error.message,
        });
        return;
      }

      logger.info("worker.cron_keepalive_ok", {
        cron: controller.cron,
        latencyMs: Date.now() - startedAt,
      });
    })();

    ctx.waitUntil(task);
  },
} satisfies ExportedHandler<Env>;
