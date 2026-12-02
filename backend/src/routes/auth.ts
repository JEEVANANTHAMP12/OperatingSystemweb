import { type Request, type Response } from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";

export function authRoutes() {
  return [
    {
      method: "get" as const,
      path: "/me",
      handler: (
        req: AuthenticatedRequest,
        res: Response,
      ): void => {
        const user = req.user as AuthenticatedUser;
        res.json({
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            userMetadata: user.userMetadata,
            appMetadata: user.appMetadata,
          },
        });
      },
    },
  ];
}
