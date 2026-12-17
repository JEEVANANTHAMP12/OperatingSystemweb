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
