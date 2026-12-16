import { type Response } from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import type { DashboardService } from "../services/dashboard.service";

export function dashboardRoutes(dashboard: DashboardService) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        try {
          const data = await dashboard.getForUser(user.id, user.token);
          res.json(data);
        } catch (error) {
          res.locals.errorMessage =
            error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: "Failed to load dashboard." });
        }
      },
    },
  ];
}
