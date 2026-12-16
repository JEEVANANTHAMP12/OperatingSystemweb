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
        } catch {
          res.status(500).json({ message: "Failed to load badges." });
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
          const userBadges = await badges.findUserBadges(user.id, user.token);
          res.json({ badges: userBadges });
        } catch {
          res.status(500).json({ message: "Failed to load badges." });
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
        try {
          const awarded = await badges.checkAndAwardForUser(
            user.id,
            user.token,
          );
          res.json({ awarded });
        } catch {
          res.status(500).json({ message: "Failed to check badges." });
        }
      },
    },
  ];
}
