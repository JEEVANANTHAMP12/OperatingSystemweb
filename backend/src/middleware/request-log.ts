import { type NextFunction, type Request, type Response } from "express";

import { logger } from "../lib/logger";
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
      const durationMs = Date.now() - startedAt;
      const requestId =
        typeof res.locals.requestId === "string" ? res.locals.requestId : null;
      const message =
        res.statusCode >= 400
          ? ((res.locals.errorMessage as string | undefined) ?? null)
          : null;

      logs.record({
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs,
        userId: user?.id ?? null,
        email: user?.email ?? null,
        message,
      });

      const logFields = {
        requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs,
        userId: user?.id ?? null,
        ...(message ? { error: message } : {}),
      };

      if (res.statusCode >= 500) {
        logger.error("api.request.error", logFields);
      } else if (res.statusCode === 401 || res.statusCode === 403) {
        logger.warn("api.request.denied", logFields);
      } else {
        logger.info("api.request", logFields);
      }
    });

    next();
  };
}
