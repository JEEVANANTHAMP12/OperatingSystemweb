import { z } from "zod";

export const setUserRoleSchema = z
  .object({
    role: z.enum(["admin", "user"]),
  })
  .strict();

export const adminUserIdParamsSchema = z.object({
  id: z.string().uuid("Invalid user id."),
});

export const adminUsersQuerySchema = z.object({
  search: z.string().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const adminSendEmailSchema = z
  .object({
    mode: z.enum([
      "single",
      "all_learners",
      "pending_welcome",
      "pending_progress",
      "all_progress",
    ]),
    to: z.string().trim().email("Invalid recipient email.").optional(),
    subject: z
      .string()
      .trim()
      .min(1, "Subject is required.")
      .max(200, "Subject is too long."),
    message: z
      .string()
      .trim()
      .min(1, "Message is required.")
      .max(10_000, "Message is too long."),
  })
  .strict();

export const adminTestEmailSchema = z
  .object({
    to: z.string().trim().email("Invalid recipient email.").optional(),
  })
  .strict();
