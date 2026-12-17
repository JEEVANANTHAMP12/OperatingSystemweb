import { type NextFunction, type Response } from "express";
import { ZodSchema, ZodError } from "zod";

import type { AuthenticatedRequest } from "../types/entities";

function sendValidationError(res: Response, error: unknown): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation error.",
      fieldErrors: error.flatten().fieldErrors,
    });
    return;
  }
  res.status(400).json({ message: "Validation error." });
}

export function validate(schema: ZodSchema<any>) {
  return function validationMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      // `parse` validates and strips unknown keys, so the sanitized result is
      // what downstream handlers should see (mass-assignment protection).
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      sendValidationError(res, error);
    }
  };
}

export function validateParams(schema: ZodSchema<any>) {
  return function validateParamsMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      req.params = schema.parse(req.params);
      next();
    } catch (error) {
      sendValidationError(res, error);
    }
  };
}

export function validateQuery(schema: ZodSchema<any>) {
  return function validateQueryMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const parsed = schema.parse(req.query);
      res.locals.validatedQuery = parsed;
      next();
    } catch (error) {
      sendValidationError(res, error);
    }
  };
}
