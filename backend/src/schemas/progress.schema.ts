import { z } from "zod";

export const setProgressSchema = z
  .object({
    completed: z.boolean(),
  })
  .strict();

export const lessonIdParamsSchema = z.object({
  lessonId: z
    .string()
    .min(1)
    .max(160)
    .regex(/^[A-Za-z0-9-]+$/, "Invalid lesson identifier."),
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

export const updateProfileSchema = z
  .object({
    fullName: z
      .string()
      .max(120)
      .regex(/^[^\r\n\0]*$/, "fullName contains invalid control characters.")
      .nullable()
      .optional(),
    avatarUrl: httpUrlSchema.nullable().optional(),
  })
  .strict();
