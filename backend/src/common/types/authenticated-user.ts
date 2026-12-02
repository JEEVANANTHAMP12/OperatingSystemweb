import type { Request } from "express";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
  role: string | null;
  userMetadata: Record<string, unknown>;
  appMetadata: Record<string, unknown>;
  token: string;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
