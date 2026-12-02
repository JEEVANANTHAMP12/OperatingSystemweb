import { type Request, type Response } from "express";
import type { AuthenticatedRequest } from "../types/entities";
import { BadgesService } from "../services/badges.service";

export function badgeRoutes(badges: BadgesService) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (_req: Request, res: Response): Promise<void> => {
        try {
          const allBadges = await badges.findAll();
          res.json({ badges: allBadges });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "get" as const,
      path: "/user",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        try {
          const userBadges = await badges.findUserBadges(user.id);
          res.json({ badges: userBadges });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "post" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          const created = await badges.create(req.body);
          res.status(201).json(created);
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "post" as const,
      path: "/check-and-award",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        const { lessonsCompleted, challengesCompleted, streak, certificationsEarned } = req.body;

        try {
          const awarded = await badges.checkAndAwardBadges({
            userId: user.id,
            lessonsCompleted: lessonsCompleted ?? 0,
            challengesCompleted: challengesCompleted ?? 0,
            streak: streak ?? 0,
            certificationsEarned: certificationsEarned ?? 0,
          });
          res.json({ awarded });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          res.status(500).json({ message: msg });
        }
      },
    },
  ];
}
