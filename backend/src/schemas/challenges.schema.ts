import { z } from "zod";

export const submitChallengeSchema = z
  .object({
    answer: z.string().min(1).max(16_384),
    timeSpent: z.number().int().min(0).max(86_400).optional().default(0),
  })
  .strict();

export const challengeIdParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(160)
    .regex(/^[A-Za-z0-9-]+$/, "Invalid challenge identifier."),
});

export const verifyCertificateParamsSchema = z.object({
  code: z
    .string()
    .min(4)
    .max(128)
    .regex(/^[A-Za-z0-9-]+$/, "Invalid certificate code."),
});

export const checkAndAwardBadgesSchema = z.object({}).strict();

export const createCertificationSchema = z
  .object({
    moduleId: z.string().min(1).max(160),
  })
  .strict();
