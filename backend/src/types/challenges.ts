export type ChallengeType = "terminal" | "code" | "quiz" | "simulation";

export type ChallengeRecord = {
  id: string;
  slug: string;
  module_id: string | null;
  lesson_id: string | null;
  module_slug?: string | null;
  lesson_slug?: string | null;
  title: string;
  description: string;
  type: ChallengeType;
  instructions: string;
  starter_code: string | null;
  solution: string | null;
  test_cases: unknown[];
  order_index: number;
  xp_points: number;
  created_at: string;
  updated_at: string;
};

export type UserChallengeProgressRecord = {
  id: string;
  user_id: string;
  challenge_id: string;
  completed: boolean;
  attempts: number;
  time_spent: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CertificationRecord = {
  id: string;
  user_id: string;
  module_id: string;
  certificate_code: string;
  issued_at: string;
};

export type BadgeRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  criteria: Record<string, unknown>;
  created_at: string;
};

export type UserBadgeRecord = {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
};

export type UserStatsRecord = {
  total_xp: number;
  lessons_completed: number;
  challenges_completed: number;
  certifications_earned: number;
  badges_earned: number;
  streak: number;
};
