import { z } from "zod";

export const createChallengeSchema = z.object({
  moduleId: z.string().uuid(),
  lessonId: z.string().uuid().optional().nullable(),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(500),
  type: z.enum(["terminal", "code", "quiz", "simulation"]),
  instructions: z.string().min(1),
  starterCode: z.string().nullable().optional(),
  solution: z.string().nullable().optional(),
  testCases: z.array(z.any()).optional().default([]),
  orderIndex: z.number().int().min(0).optional().default(0),
  xpPoints: z.number().int().min(0).optional().default(10),
});

export const updateChallengeSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().min(1).max(500).optional(),
  type: z.enum(["terminal", "code", "quiz", "simulation"]).optional(),
  instructions: z.string().min(1).optional(),
  starterCode: z.string().nullable().optional(),
  solution: z.string().nullable().optional(),
  testCases: z.array(z.any()).optional(),
  orderIndex: z.number().int().min(0).optional(),
  xpPoints: z.number().int().min(0).optional(),
});

export const submitChallengeSchema = z.object({
  answer: z.string().min(1),
  timeSpent: z.number().int().min(0).optional().default(0),
});

export const createBadgeSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(500),
  icon: z.string().min(1).max(10),
  criteria: z.record(z.any()).optional().default({}),
});
