import { z } from "zod";

export const setProgressSchema = z.object({
  completed: z.boolean(),
});

const httpUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "avatarUrl must be an http or https URL." },
  );

export const updateProfileSchema = z.object({
  fullName: z.string().max(120).nullable().optional(),
  avatarUrl: httpUrlSchema.nullable().optional(),
});
