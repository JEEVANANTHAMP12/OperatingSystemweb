import { type Response } from "express";

import type { AdminService } from "../services/admin.service";
import type { AuthenticatedRequest } from "../types/entities";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export type AdminRoutesOptions = {
  onRoleUpdated?: (userId: string) => void;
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
  ];
}
