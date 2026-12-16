import { type Request, type Response } from "express";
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
  ];
}
