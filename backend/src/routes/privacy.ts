import { type Request, type Response } from "express";

import type { CookieConsentInput } from "../schemas/privacy.schema";
import {
  CookieConsentOwnershipError,
  type CookieConsentRecord,
  type CookieConsentService,
} from "../services/privacy.service";
import type { TokenVerifier } from "../services/token-verifier";

export function privacyRoutes(
  cookieConsents: CookieConsentService,
  tokenVerifier?: TokenVerifier,
) {
  return [
    {
      method: "post" as const,
      path: "/cookie-consent",
      handler: async (req: Request, res: Response): Promise<void> => {
        const body = req.body as CookieConsentInput;

        let userId: string | null = null;
        let userEmail: string | null = null;

        const authHeader = req.headers.authorization;
        if (tokenVerifier && authHeader) {
          const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
          if (match?.[1]) {
            try {
              const verified = await tokenVerifier.verify(match[1].trim());
              userId = typeof verified.sub === "string" ? verified.sub : null;
              userEmail =
                typeof verified.email === "string" ? verified.email : null;
            } catch {
              // Consent collection still succeeds for anonymous/expired callers.
            }
          }
        }

        let record: CookieConsentRecord;
        try {
          record = await cookieConsents.recordConsent(body, {
            userId,
            userEmail,
          });
        } catch (error) {
          if (error instanceof CookieConsentOwnershipError) {
            res.status(403).json({ message: error.message });
            return;
          }
          res.locals.errorMessage =
            error instanceof Error
              ? error.message
              : "Failed to persist cookie consent.";
          res.status(503).json({
            message: "Cookie consent could not be persisted.",
          });
          return;
        }

        const cookieValue = encodeURIComponent(
          JSON.stringify({
            v: record.policyVersion,
            essential: true,
            preferences: record.preferences,
            analytics: record.analytics,
            action: record.action,
            updatedAt: record.updatedAt,
          }),
        );

        const forwardedProtoHeader = req.headers["x-forwarded-proto"];
        const forwardedProto = (
          Array.isArray(forwardedProtoHeader)
            ? forwardedProtoHeader[0]
            : forwardedProtoHeader
        )
          ?.split(",")[0]
          ?.trim()
          .toLowerCase();
        const isSecure = req.secure || forwardedProto === "https";
        res.cookie("os_learn_cookie_consent", cookieValue, {
          maxAge: 365 * 24 * 60 * 60 * 1000,
          path: "/",
          sameSite: "lax",
          secure: isSecure,
          httpOnly: false,
        });

        res.status(201).json({
          saved: true,
          record,
        });
      },
    },
  ];
}
