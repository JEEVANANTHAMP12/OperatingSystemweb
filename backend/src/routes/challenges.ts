import { type Request, type Response } from "express";
import type { AuthenticatedRequest } from "../types/entities";
import { ChallengesService } from "../services/challenges.service";
import { CertificationsService } from "../services/certifications.service";

export function challengeRoutes(
  challenges: ChallengesService,
  certifications: CertificationsService,
) {
  return [
    {
      method: "get" as const,
      path: "/",
      handler: async (req: Request, res: Response): Promise<void> => {
        const moduleId = req.query.moduleId as string | undefined;
        const result = await challenges.findAll(moduleId);
        res.json(result);
      },
    },
    {
      method: "get" as const,
      path: "/:id",
      handler: (req: Request, res: Response): void => {
        try {
          const challenge = challenges.findOne(req.params.id as string);
          res.json(challenge);
        } catch {
          res.status(404).json({ message: "Challenge not found." });
        }
      },
    },
    {
      method: "get" as const,
      path: "/lesson/:lessonId",
      handler: (req: Request, res: Response): void => {
        const result = challenges.findByLesson(req.params.lessonId as string);
        res.json(result);
      },
    },
    {
      method: "post" as const,
      path: "/",
      handler: async (
        req: AuthenticatedRequest,
        res: Response,
      ): Promise<void> => {
        try {
          const created = challenges.create(req.body);
          res.status(201).json(created);
        } catch {
          res.status(500).json({ message: "Failed to create challenge." });
        }
      },
    },
    {
      method: "put" as const,
      path: "/:id",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        try {
          const updated = challenges.update(req.params.id as string, req.body);
          res.json(updated);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "Challenge not found.") {
            res.status(404).json({ message: "Challenge not found." });
          } else {
            res.status(500).json({ message: "Failed to update challenge." });
          }
        }
      },
    },
    {
      method: "delete" as const,
      path: "/:id",
      handler: (req: AuthenticatedRequest, res: Response): void => {
        try {
          const result = challenges.remove(req.params.id as string);
          res.json(result);
        } catch {
          res.status(404).json({ message: "Challenge not found." });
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
        const { answer, timeSpent } = req.body;

        if (typeof answer !== "string") {
          res.status(400).json({ message: "answer is required." });
          return;
        }

        try {
          const challenge = challenges.findOne(challengeId as string);

          // Evaluate the answer against the challenge solution. Quiz answers are
          // compared exactly (trimmed, case-insensitive); code/terminal answers
          // are compared when a solution is configured. An attempt without a
          // verifiable solution must never count as a correct completion.
          const normalizedAnswer = answer.trim().toLowerCase();
          const normalizedSolution = challenge.solution?.trim().toLowerCase() ?? null;
          const isCorrect =
            challenge.type === "quiz"
              ? normalizedAnswer === normalizedSolution
              : Boolean(normalizedSolution) && normalizedAnswer === normalizedSolution;

          const result = await certifications.completeChallenge({
            userId: user.id,
            challengeId: challengeId as string,
            xpPoints: challenge.xp_points,
            correct: isCorrect,
          });

          res.json({
            challengeId,
            correct: isCorrect,
            completed: result.progress.completed,
            xpEarned: result.xpEarned,
            isNewCompletion: result.isNewCompletion,
            message: isCorrect
              ? "Challenge completed successfully!"
              : "Keep trying. Review the lesson and attempt again.",
          });
        } catch {
          res.status(404).json({ message: "Challenge not found." });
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
          const progress = await certifications.findAllByUser(user.id);
          res.json({ progress });
        } catch (err) {
          console.error("[CHALLENGES_USER_PROGRESS_ERROR]", err);
          res.json({ progress: [] });
        }
      },
    },
  ];
}

export function certificationRoutes(certifications: CertificationsService) {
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
          const certs = await certifications.findAllByUser(user.id);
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
        const { moduleId, certificateCode } = req.body;

        if (!moduleId || !certificateCode) {
          res.status(400).json({ message: "moduleId and certificateCode are required." });
          return;
        }

        try {
          const created = await certifications.create({
            userId: user.id,
            moduleId,
            certificateCode,
          });
          res.status(201).json(created);
        } catch {
          res.status(500).json({ message: "Failed to create certification." });
        }
      },
    },
  ];
}
