import { type NextFunction, type Response } from "express";
import { ZodSchema, ZodError } from "zod";

import type { AuthenticatedRequest } from "../types/entities";

export function validate(schema: ZodSchema<any>) {
  return function validationMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          message: "Validation error.",
          fieldErrors: error.flatten().fieldErrors,
        });
        return;
      }
      res.status(400).json({ message: "Validation error." });
    }
  };
}
