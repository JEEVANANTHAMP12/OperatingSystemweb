import { z } from "zod";

export const setProgressSchema = z.object({
  completed: z.boolean(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
});
