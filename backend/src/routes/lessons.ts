import { type Request, type Response } from "express";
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
          moduleId =
            typeof moduleIdQuery[0] === "string" ? moduleIdQuery[0] : undefined;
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
  ];
}
