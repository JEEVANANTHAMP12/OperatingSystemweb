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

const TRUSTED_AVATAR_HOSTS = new Set([
  "lh3.googleusercontent.com",
  "avatars.githubusercontent.com",
  "github.com",
  "secure.gravatar.com",
  "www.gravatar.com",
]);

function isTrustedAvatarHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (TRUSTED_AVATAR_HOSTS.has(host)) return true;
  if (host.endsWith(".supabase.co") && host.split(".").length === 3) return true;
  return false;
}

const httpsAvatarUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "https:") return false;
        if (parsed.username || parsed.password) return false;
        return isTrustedAvatarHost(parsed.hostname);
      } catch {
        return false;
      }
    },
    {
      message:
        "avatarUrl must be an HTTPS URL from Supabase Storage or a supported OAuth avatar provider.",
    },
  );

export const updateProfileSchema = z
  .object({
    fullName: z
      .string()
      .max(120)
      .regex(/^[^\r\n\0]*$/, "fullName contains invalid control characters.")
      .nullable()
      .optional(),
    avatarUrl: httpsAvatarUrlSchema.nullable().optional(),
  })
  .strict();
