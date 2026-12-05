import { type Request, type Response } from "express";

import type { AuthenticatedRequest } from "../types/entities";
import { ModulesService } from "../services/modules.service";

export function moduleRoutes(modules: ModulesService) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: (_req: Request, res: Response) => {
        res.json(modules.findAll());
      },
    },
    {
      method: "get" as const,
      path: "/:id",
      handler: (req: Request, res: Response): void => {
        try {
          const mod = modules.findOne(req.params.id as string);
          res.json(mod);
        } catch {
          res.status(404).json({ message: "Module not found." });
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
          const created = modules.create(req.body);
          res.status(201).json(created);
        } catch (error) {
          const msg = error instanceof Error ? error.message : "";
          if (msg.includes("already exists")) {
            res.status(409).json({ message: "A module with that slug already exists." });
          } else {
            res.status(500).json({ message: "Failed to create module." });
          }
        }
      },
    },
    {
      method: "patch" as const,
      path: "/:id",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        try {
          const mod = modules.update(req.params.id as string, req.body);
          res.json(mod);
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          if (msg.includes("already exists")) {
            res.status(409).json({ message: msg });
          } else if (msg === "Module not found.") {
            res.status(404).json({ message: msg });
          } else {
            res.status(500).json({ message: msg });
          }
        }
      },
    },
    {
      method: "delete" as const,
      path: "/:id",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        try {
          const result = modules.remove(req.params.id as string);
          res.json(result);
        } catch {
          res.status(404).json({ message: "Module not found." });
        }
      },
    },
  ];
}
