import { type Request, type Response } from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import { UsersService } from "../services/users.service";

export function userRoutes(users: UsersService) {
  return [
    {
      method: "get" as const,
      path: "/me",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        try {
          const profile = await users.getProfile(user.id, user.token);
          res.json(profile);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Profile not found.") {
            res.status(404).json({ message: "Profile not found." });
          } else {
            res.status(500).json({ message: "Failed to load profile." });
          }
        }
      },
    },
    {
      method: "patch" as const,
      path: "/me",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        try {
          const profile = await users.updateProfile(
            user.id,
            user.token,
            req.body,
          );
          res.json(profile);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Profile not found.") {
            res.status(404).json({ message: "Profile not found." });
          } else {
            res.status(500).json({ message: "Failed to update profile." });
          }
        }
      },
    },
  ];
}
