import { type Response } from "express";

import type { PresenceService } from "../services/presence.service";
import type { AuthenticatedRequest } from "../types/entities";

export function presenceRoutes(presence: PresenceService) {
  return [
    {
      method: "post" as const,
      path: "/heartbeat",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        if (!req.user) {
          res.status(401).json({ message: "Missing bearer token." });
          return;
        }

        const entry = presence.touch(req.user);
        res.json({
          ok: true,
          userId: entry.id,
          lastSeenAt: entry.lastSeenAt,
        });
      },
    },
  ];
}
