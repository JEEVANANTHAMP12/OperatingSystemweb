import { type Request, type Response } from "express";
import { createChallengeAttemptLimiter } from "../lib/domain";
import type { AuthenticatedRequest } from "../types/entities";
import { ChallengesService } from "../services/challenges.service";
import { CertificationsService } from "../services/certifications.service";
import { BadgesService } from "../services/badges.service";
import type { OnboardingEmailService } from "../services/email.service";
import { ServiceRoleConfigurationError } from "../services/supabase.service";

export function challengeRoutes(
  challenges: ChallengesService,
  badges?: BadgesService,
  onboardingEmails?: OnboardingEmailService,
) {
  const checkAttemptLimit = createChallengeAttemptLimiter();
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (req: Request, res: Response): Promise<void> => {
        try {
          const moduleId = req.query.moduleId as string | undefined;
          const result = await challenges.findPublicAll(moduleId);
          res.json(result);
        } catch {
          res.status(500).json({ message: "Failed to load challenges." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/user/progress",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        try {
          const progress = await challenges.findUserProgress(
            user.id,
            user.token,
          );
          res.json({ progress });
        } catch (err) {
          console.error("[CHALLENGES_USER_PROGRESS_ERROR]", err);
          res.status(500).json({ message: "Failed to load challenge progress." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/lesson/:lessonId",
      handler: async (req: Request, res: Response): Promise<void> => {
        try {
          const result = await challenges.findPublicByLesson(
            req.params.lessonId as string,
          );
          res.json(result);
        } catch {
          res.status(500).json({ message: "Failed to load lesson challenges." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/:id",
      handler: async (req: Request, res: Response): Promise<void> => {
        try {
          const challenge = await challenges.findPublicOne(
            req.params.id as string,
          );
          res.json(challenge);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Challenge not found.") {
            res.status(404).json({ message: "Challenge not found." });
          } else if (error instanceof ServiceRoleConfigurationError) {
            res.status(503).json({
              message:
                "Challenge writes are unavailable until server-side database access is configured.",
            });
          } else {
            res.status(500).json({ message: "Failed to load challenge." });
          }
        }
      },
    },
    {
      method: "post" as const,
      path: "/:id/attempt",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        const { id: challengeId } = req.params;
        const { answer, timeSpent } = req.body as {
          answer: unknown;
          timeSpent?: number;
        };

        if (typeof answer !== "string") {
          res.status(400).json({ message: "answer is required." });
          return;
        }

        const attemptLimit = checkAttemptLimit(
          `${user.id}:${String(challengeId).toLowerCase()}`,
        );
        if (!attemptLimit.allowed) {
          res.setHeader("Retry-After", String(attemptLimit.retryAfterSeconds));
          res.status(429).json({
            message: `Too many attempts for this challenge. Try again in ${attemptLimit.retryAfterSeconds}s.`,
          });
          return;
        }

        try {
          const result = await challenges.submitAttempt({
            userId: user.id,
            accessToken: user.token,
            challengeIdOrSlug: challengeId as string,
            answer,
            timeSpent: typeof timeSpent === "number" ? timeSpent : 0,
          });

          let newlyAwardedBadges: unknown[] = [];
          if (result.isNewCompletion && badges) {
            newlyAwardedBadges = await badges
              .checkAndAwardForUser(user.id, user.token)
              .catch(() => []);
          }
          if (result.isNewCompletion && onboardingEmails) {
            await onboardingEmails
              .notifyProgressStarted(user, {
                activityTitle: result.challengeTitle,
                kind: "challenge",
              })
              .catch(() => ({ sent: false }));
          }

          res.json({
            challengeId: result.challengeId,
            correct: result.correct,
            completed: result.completed,
            attempts: result.progress.attempts,
            xpEarned: result.xpEarned,
            isNewCompletion: result.isNewCompletion,
            newlyAwardedBadges,
            message: result.correct
              ? "Challenge completed successfully!"
              : "Keep trying. Review the lesson and attempt again.",
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Challenge not found.") {
            res.status(404).json({ message: "Challenge not found." });
          } else if (error instanceof ServiceRoleConfigurationError) {
            res.status(503).json({
              message:
                "Challenge writes are unavailable until server-side database access is configured.",
            });
          } else {
            res.locals.errorMessage =
              message || "Failed to submit challenge attempt.";
            res
              .status(500)
              .json({ message: "Failed to submit challenge attempt." });
          }
        }
      },
    },
  ];
}

export function certificationRoutes(
  certifications: CertificationsService,
  badges?: BadgesService,
) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        try {
          const certs = await certifications.findAllByUser(
            user.id,
            user.token,
          );
          res.json({ certifications: certs });
        } catch {
          res.status(500).json({ message: "Failed to load certifications." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/verify/:code",
      handler: async (req: Request, res: Response): Promise<void> => {
        try {
          const cert = await certifications.findOne(req.params.code as string);
          if (!cert) {
            res.status(404).json({ message: "Certificate not found." });
            return;
          }
          res.json({ valid: true, certification: cert });
        } catch {
          res.status(500).json({ message: "Failed to verify certificate." });
        }
      },
    },
    {
      method: "post" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        const user = req.user as AuthenticatedRequest["user"] & { token: string };
        const { moduleId } = req.body as { moduleId: string };

        try {
          const result = await certifications.issueForModule({
            userId: user.id,
            accessToken: user.token,
            moduleIdOrSlug: moduleId,
          });

          if (result.created && badges) {
            await badges
              .checkAndAwardForUser(user.id, user.token)
              .catch(() => []);
          }

          res
            .status(result.created ? 201 : 200)
            .json(result.certification);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message.includes("not found")) {
            res.status(404).json({ message });
          } else if (message.includes("Complete every lesson")) {
            res.status(403).json({ message });
          } else {
            res.status(500).json({ message: "Failed to create certification." });
          }
        }
      },
    },
  ];
}
