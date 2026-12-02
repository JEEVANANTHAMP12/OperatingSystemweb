export type ProfileRecord = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ModuleRecord = {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  created_at: string;
  updated_at: string;
};

export type LessonSummary = {
  id: string;
  module_id: string;
  title: string;
  slug: string;
  description: string;
  duration: string;
  level: string;
  order: number;
  created_at: string;
  updated_at: string;
};

export type LessonDetail = LessonSummary & {
  content: string;
};

export type ProgressRecord = {
  id: string;
  user_id: string;
  lesson_id: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthenticatedUser = {
  id: string;
  email: string | null;
  role: string | null;
  userMetadata: Record<string, unknown>;
  appMetadata: Record<string, unknown>;
  token: string;
};

export type AuthenticatedRequest = import("express").Request & {
  user?: AuthenticatedUser;
};
