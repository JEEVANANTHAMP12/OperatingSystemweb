import { z } from "zod";

export const submitChallengeSchema = z.object({
  answer: z.string().min(1),
  timeSpent: z.number().int().min(0).optional().default(0),
});

export const checkAndAwardBadgesSchema = z.object({}).strict();

export const createCertificationSchema = z
  .object({
    moduleId: z.string().min(1).max(160),
  })
  .strict();
