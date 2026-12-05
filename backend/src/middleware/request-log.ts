import { type NextFunction, type Request, type Response } from "express";

import type { RequestLogService } from "../services/request-log.service";
import type { AuthenticatedRequest } from "../types/entities";

/** Records every API request once its response has been sent. */
export function requestLogger(logs: RequestLogService) {
  return function requestLoggerMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    if (!req.path.startsWith("/api")) {
      next();
      return;
    }

    const startedAt = Date.now();

    res.on("finish", () => {
      const user = (req as AuthenticatedRequest).user;
      const message =
        res.statusCode >= 400
          ? ((res.locals.errorMessage as string | undefined) ?? null)
          : null;

      logs.record({
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
        userId: user?.id ?? null,
        email: user?.email ?? null,
        message,
      });
    });

    next();
  };
}
