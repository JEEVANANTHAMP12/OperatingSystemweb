import { type Response } from "express";

import type { AdminService } from "../services/admin.service";
import type {
  EmailService,
  OnboardingEmailService,
} from "../services/email.service";
import type { CookieConsentService } from "../services/privacy.service";
import type { AuthenticatedRequest } from "../types/entities";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export type AdminRoutesOptions = {
  onRoleUpdated?: (userId: string) => void;
  emailService?: EmailService;
  onboardingEmails?: OnboardingEmailService;
  cookieConsents?: CookieConsentService;
};

export function adminRoutes(
  admin: AdminService,
  options: AdminRoutesOptions = {},
) {
  return [
    {
      method: "get" as const,
      path: "/overview",
      handler: async (
        _req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          res.json(await admin.getOverview());
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load overview.",
          );
          res.status(500).json({ message: "Failed to load overview." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/users",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          const validated = res.locals.validatedQuery as
            | { search: string; page: number; perPage: number }
            | undefined;
          const search =
            validated?.search ??
            (typeof req.query.search === "string" ? req.query.search : "");
          const page =
            validated?.page ??
            Number.parseInt(String(req.query.page ?? "1"), 10);
          const perPage =
            validated?.perPage ??
            Number.parseInt(String(req.query.perPage ?? "20"), 10);

          res.json(
            await admin.getUsers({
              search,
              page: Number.isFinite(page) ? page : 1,
              perPage: Number.isFinite(perPage) ? perPage : 20,
            }),
          );
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load users.",
          );
          res.status(500).json({ message: "Failed to load users." });
        }
      },
    },
    {
      method: "patch" as const,
      path: "/users/:id/role",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          const actorId = req.user?.id;
          if (!actorId) {
            res.status(401).json({ message: "Missing bearer token." });
            return;
          }

          const role = (req.body as { role?: unknown })?.role;
          const makeAdmin = role === "admin";
          const targetUserId = req.params.id as string;
          const result = await admin.setUserRole(
            actorId,
            targetUserId,
            makeAdmin,
          );
          options.onRoleUpdated?.(targetUserId);

          res.json(result);
        } catch (error) {
          const message = errorMessage(error, "Failed to update user role.");
          const status = message.includes("your own admin")
            ? 400
            : message.includes("not found")
              ? 404
              : 500;
          if (status === 500) {
            res.locals.errorMessage = message;
          }
          res.status(status).json({
            message:
              status === 400
                ? message
                : status === 404
                  ? "User not found."
                  : "Failed to update user role.",
          });
        }
      },
    },
    {
      method: "get" as const,
      path: "/analytics",
      handler: async (
        _req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          res.json(await admin.getAnalytics());
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load analytics.",
          );
          res.status(500).json({ message: "Failed to load analytics." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/system",
      handler: async (
        _req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          res.json(await admin.getSystem());
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load system status.",
          );
          res.status(500).json({ message: "Failed to load system status." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/emails",
      handler: async (
        _req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          const data = await admin.getEmailUsers();
          const smtp = options.emailService?.getSmtpStatus() ?? {
            configured: false,
            host: null,
            port: 465,
            fromEmail: null,
            fromName: "OS.learn",
          };
          res.json({ smtp, ...data });
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load email settings.",
          );
          res.status(500).json({ message: "Failed to load email settings." });
        }
      },
    },
    {
      method: "post" as const,
      path: "/emails/test",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          if (!options.emailService?.isConfigured) {
            res.status(400).json({
              message:
                "SMTP is not configured on the backend. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.",
            });
            return;
          }

          const to =
            (req.body as { to?: string })?.to?.trim() || req.user?.email;
          if (!to) {
            res.status(400).json({ message: "Recipient email is required." });
            return;
          }

          await options.emailService.verifyConnection();
          await options.emailService.sendCustomEmail({
            to,
            subject: "OS.learn SMTP Test Email",
            message:
              "Your OS.learn backend SMTP configuration is working properly and ready to deliver onboarding and admin emails.",
          });

          res.json({ ok: true, to, message: `Test email sent to ${to}.` });
        } catch (error) {
          const msg = errorMessage(error, "SMTP test failed.");
          res.locals.errorMessage = msg;
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "post" as const,
      path: "/emails/send",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          if (!options.emailService?.isConfigured) {
            res.status(400).json({
              message:
                "SMTP is not configured on the backend. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.",
            });
            return;
          }

          const body = req.body as {
            mode:
              | "single"
              | "all_learners"
              | "pending_welcome"
              | "pending_progress"
              | "all_progress";
            to?: string;
            subject: string;
            message: string;
          };

          if (body.mode === "single") {
            if (!body.to) {
              res.status(400).json({ message: "Recipient email is required." });
              return;
            }
            await options.emailService.sendCustomEmail({
              to: body.to,
              subject: body.subject,
              message: body.message,
            });
            res.json({ sent: 1, failed: 0, errors: [] });
            return;
          }

          const { users } = await admin.getEmailUsers();
          const targets = users.filter((u) => {
            if (!u.email) return false;
            if (body.mode === "pending_welcome") {
              return !u.welcomeEmailSentAt && !u.isAdmin;
            }
            if (body.mode === "pending_progress") {
              return (
                !u.isAdmin &&
                !u.progressEmailSentAt &&
                (u.completedLessons > 0 || u.completedChallenges > 0)
              );
            }
            return !u.isAdmin;
          });

          let sent = 0;
          let failed = 0;
          let trackingFailed = 0;
          const errors: string[] = [];

          for (const target of targets) {
            try {
              if (body.mode === "pending_welcome" && options.onboardingEmails) {
                const result = await options.onboardingEmails.sendWelcomeToUser({
                  id: target.id,
                  email: target.email!,
                  fullName: target.fullName,
                });
                if (!result.trackingSaved) trackingFailed += 1;
              } else if (
                (body.mode === "pending_progress" ||
                  body.mode === "all_progress") &&
                options.onboardingEmails
              ) {
                const result = await options.onboardingEmails.sendProgressToUser({
                  id: target.id,
                  email: target.email!,
                  fullName: target.fullName,
                  completedLessons: target.completedLessons,
                  totalLessons: target.totalLessons,
                  completedChallenges: target.completedChallenges,
                  totalXp: target.totalXp,
                });
                if (!result.trackingSaved) trackingFailed += 1;
              } else {
                await options.emailService.sendCustomEmail({
                  to: target.email!,
                  subject: body.subject,
                  message: body.message,
                });
              }
              sent += 1;
            } catch (err) {
              failed += 1;
              if (errors.length < 10) {
                errors.push(`${target.email}: ${errorMessage(err, "Failed")}`);
              }
            }
          }

          res.json({ sent, failed, trackingFailed, errors });
        } catch (error) {
          const msg = errorMessage(error, "Failed to send emails.");
          res.locals.errorMessage = msg;
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "post" as const,
      path: "/emails/welcome/:id",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          if (!options.onboardingEmails || !options.emailService?.isConfigured) {
            res.status(400).json({
              message:
                "SMTP is not configured on the backend. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.",
            });
            return;
          }

          const targetId = req.params.id as string;
          const { users } = await admin.getEmailUsers();
          const target = users.find((u) => u.id === targetId);
          if (!target || !target.email) {
            res.status(404).json({ message: "User email not found." });
            return;
          }

          const result = await options.onboardingEmails.sendWelcomeToUser({
            id: target.id,
            email: target.email,
            fullName: target.fullName,
          });

          res.json({ ...result, to: target.email });
        } catch (error) {
          const msg = errorMessage(error, "Failed to send welcome email.");
          res.locals.errorMessage = msg;
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "post" as const,
      path: "/emails/progress/:id",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          if (!options.onboardingEmails || !options.emailService?.isConfigured) {
            res.status(400).json({
              message:
                "SMTP is not configured on the backend. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.",
            });
            return;
          }

          const targetId = req.params.id as string;
          const { users } = await admin.getEmailUsers();
          const target = users.find((u) => u.id === targetId);
          if (!target || !target.email) {
            res.status(404).json({ message: "User email not found." });
            return;
          }

          const result = await options.onboardingEmails.sendProgressToUser({
            id: target.id,
            email: target.email,
            fullName: target.fullName,
            completedLessons: target.completedLessons,
            totalLessons: target.totalLessons,
            completedChallenges: target.completedChallenges,
            totalXp: target.totalXp,
          });

          res.json({ ...result, to: target.email });
        } catch (error) {
          const msg = errorMessage(error, "Failed to send progress email.");
          res.locals.errorMessage = msg;
          res.status(500).json({ message: msg });
        }
      },
    },
    {
      method: "get" as const,
      path: "/cookie-consents",
      handler: async (
        _req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          if (!options.cookieConsents) {
            res.json({
              summary: {
                total: 0,
                acceptAll: 0,
                rejectNonEssential: 0,
                custom: 0,
                preferencesEnabled: 0,
                analyticsEnabled: 0,
              },
              recent: [],
            });
            return;
          }
          res.json(await options.cookieConsents.getCollectedConsents());
        } catch (error) {
          res.locals.errorMessage = errorMessage(
            error,
            "Failed to load cookie consent records.",
          );
          res
            .status(503)
            .json({ message: "Failed to load cookie consent records." });
        }
      },
    },
  ];
}
