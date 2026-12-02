import { type Request, type Response } from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import { ProgressService } from "../services/progress.service";

export function progressRoutes(progress: ProgressService) {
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
          const records = await progress.list(user.id, user.token);
          res.json({ progress: records });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "put" as const,
      path: "/:lessonId",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        const { lessonId } = req.params as { lessonId: string };
        const { completed } = req.body;

        if (typeof completed !== "boolean") {
          res.status(400).json({ message: "completed must be a boolean." });
          return;
        }

        try {
          const record = await progress.setCompleted(
            user.id,
            user.token,
            lessonId,
            completed,
          );
          res.json({ progress: record });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          if (msg === "Lesson not found.") {
            res.status(404).json({ message: msg });
          } else {
            res.status(500).json({ message: msg });
          }
        }
      },
    },
  ];
}
