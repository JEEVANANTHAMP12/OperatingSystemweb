import { type Response } from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import { ProgressService } from "../services/progress.service";
import type { CertificationsService } from "../services/certifications.service";
import type { BadgesService } from "../services/badges.service";
import type { OnboardingEmailService } from "../services/email.service";
import { ServiceRoleConfigurationError } from "../services/supabase.service";

export function progressRoutes(
  progress: ProgressService,
  certifications?: CertificationsService,
  badges?: BadgesService,
  onboardingEmails?: OnboardingEmailService,
) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        try {
          const records = await progress.list(user.id, user.token);
          res.json({ progress: records });
        } catch (error) {
          res.locals.errorMessage =
            error instanceof Error ? error.message : "Failed to load progress.";
          res.status(500).json({ message: "Failed to load progress." });
        }
      },
    },
    {
      method: "put" as const,
      path: "/:lessonId",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedUser;
        const { lessonId } = req.params as { lessonId: string };
        const { completed } = req.body;

        if (typeof completed !== "boolean") {
          res.status(400).json({ message: "completed must be a boolean." });
          return;
        }

        try {
          const { record, dbLessonId, lessonTitle } = await progress.setCompleted(
            user.id,
            user.token,
            lessonId,
            completed,
          );

          let newlyIssuedCertification = null;
          let newlyAwardedBadges: unknown[] = [];

          if (completed) {
            if (certifications) {
              newlyIssuedCertification = await certifications
                .issueIfEligibleForLesson(user.id, user.token, dbLessonId)
                .catch(() => null);
            }
            if (badges) {
              newlyAwardedBadges = await badges
                .checkAndAwardForUser(user.id, user.token)
                .catch(() => []);
            }
            if (onboardingEmails) {
              await onboardingEmails
                .notifyProgressStarted(user, {
                  activityTitle: lessonTitle,
                  kind: "lesson",
                })
                .catch(() => ({ sent: false }));
            }
          }

          res.json({
            progress: record,
            newlyIssuedCertification,
            newlyAwardedBadges,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Lesson not found.") {
            res.status(404).json({ message: "Lesson not found." });
          } else if (error instanceof ServiceRoleConfigurationError) {
            res.status(503).json({
              message:
                "Progress writes are unavailable until server-side database access is configured.",
            });
          } else {
            res.locals.errorMessage = message || "Failed to update progress.";
            res.status(500).json({ message: "Failed to update progress." });
          }
        }
      },
    },
  ];
}
