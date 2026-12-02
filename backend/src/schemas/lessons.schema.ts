import { z } from "zod";

export const createLessonSchema = z.object({
  moduleId: z.string().uuid(),
  title: z.string().min(1).max(160),
  slug: z
    .string()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "slug must be lowercase words separated by hyphens",
    }),
  content: z.string().min(1),
  description: z.string().max(2000).optional(),
  duration: z.string().max(40).optional(),
  level: z.string().max(40).optional(),
  order: z.number().int().min(0).optional(),
});

export const updateLessonSchema = z.object({
  moduleId: z.string().uuid().optional(),
  title: z.string().min(1).max(160).optional(),
  slug: z
    .string()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "slug must be lowercase words separated by hyphens",
    })
    .optional(),
  content: z.string().optional(),
  description: z.string().max(2000).optional(),
  duration: z.string().max(40).optional(),
  level: z.string().max(40).optional(),
  order: z.number().int().min(0).optional(),
});

export const listLessonsQuerySchema = z.object({
  moduleId: z.string().uuid().optional(),
  moduleSlug: z.string().optional(),
});
