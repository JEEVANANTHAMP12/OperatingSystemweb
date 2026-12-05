import { z } from "zod";

export const setUserRoleSchema = z.object({
  role: z.enum(["admin", "user"]),
});
