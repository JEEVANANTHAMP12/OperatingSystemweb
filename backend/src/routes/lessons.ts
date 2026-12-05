import { type Request, type Response } from "express";

import type { AuthenticatedRequest } from "../types/entities";
import { LessonsService } from "../services/lessons.service";

export function lessonRoutes(lessons: LessonsService) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: (req: Request, res: Response): void => {
        const moduleIdQuery = req.query.moduleId;
        let moduleId: string | undefined;
        if (Array.isArray(moduleIdQuery)) {
          moduleId = typeof moduleIdQuery[0] === "string" ? moduleIdQuery[0] : undefined;
        } else if (typeof moduleIdQuery === "string") {
          moduleId = moduleIdQuery;
        }
        const filtered = lessons.findAll(moduleId);
        res.json(filtered);
      },
    },
    {
      method: "get" as const,
      path: "/:slug",
      handler: (req: Request, res: Response): void => {
        try {
          const lesson = lessons.findBySlug(req.params.slug as string);
          res.json(lesson);
        } catch {
          res.status(404).json({ message: "Lesson not found." });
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
          const created = lessons.create(req.body);
          res.status(201).json(created);
        } catch (error) {
          const msg = error instanceof Error ? error.message : "";
          if (msg.includes("already exists")) {
            res.status(409).json({ message: "A lesson with that slug already exists." });
          } else {
            res.status(500).json({ message: "Failed to create lesson." });
          }
        }
      },
    },
    {
      method: "patch" as const,
      path: "/:id",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        try {
          const updated = lessons.update(req.params.id as string, req.body);
          res.json(updated);
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          if (msg.includes("already exists")) {
            res.status(409).json({ message: msg });
          } else if (msg === "Lesson not found.") {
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
          const result = lessons.remove(req.params.id as string);
          res.json(result);
        } catch {
          res.status(404).json({ message: "Lesson not found." });
        }
      },
    },
  ];
}
