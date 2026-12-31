import { z } from "zod";

export const cookieConsentSchema = z
  .object({
    visitorId: z
      .string()
      .trim()
      .min(8, "visitorId is too short.")
      .max(120, "visitorId is too long.")
      .regex(/^[A-Za-z0-9._:-]+$/, "visitorId contains invalid characters."),
    essential: z.literal(true).default(true),
    preferences: z.boolean(),
    analytics: z.boolean(),
    action: z.enum(["accept_all", "reject_non_essential", "custom"]),
    policyVersion: z.string().trim().min(1).max(32).optional().default("2026-12"),
  })
  .strict();

export type CookieConsentInput = z.infer<typeof cookieConsentSchema>;
