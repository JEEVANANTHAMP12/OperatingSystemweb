import { z } from "zod";

export const createModuleSchema = z.object({
  title: z.string().min(1).max(120),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "slug must be lowercase words separated by hyphens",
    }),
  description: z.string().max(2000).optional(),
  order: z.number().int().min(0).optional(),
});

export const updateModuleSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "slug must be lowercase words separated by hyphens",
    })
    .optional(),
  description: z.string().max(2000).optional(),
  order: z.number().int().min(0).optional(),
});
