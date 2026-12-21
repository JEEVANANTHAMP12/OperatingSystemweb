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

export type ModuleWithLessons = ModuleRecord & {
  lessons: LessonSummary[];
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

export type CurriculumResult = {
  modules: ModuleWithLessons[];
  lessons: LessonSummary[];
  error: string | null;
};

export type LessonResult = {
  lesson: (LessonDetail & { module: ModuleRecord }) | null;
  error: string | null;
};

export type ChallengeRecord = {
  id: string;
  slug: string;
  module_id: string | null;
  lesson_id: string | null;
  module_slug?: string | null;
  lesson_slug?: string | null;
  title: string;
  description: string;
  type: "terminal" | "code" | "quiz" | "simulation";
  instructions: string;
  starter_code: string | null;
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
  time_spent?: number;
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

export type UserStats = {
  totalXp: number;
  lessonsCompleted: number;
  challengesCompleted: number;
  certificationsEarned: number;
  badgesEarned: number;
  streak: number;
};

export type DashboardModuleSummary = {
  id: string;
  title: string;
  slug: string;
  description: string;
  totalLessons: number;
  completedLessons: number;
  progressPct: number;
  nextLessonSlug: string | null;
  nextLessonTitle: string | null;
};

export type DashboardActivity = {
  id: string;
  type: "lesson" | "challenge";
  title: string;
  moduleTitle: string | null;
  completedAt: string;
};

export type DashboardData = {
  generatedAt: string;
  user: {
    fullName: string | null;
    avatarUrl: string | null;
    memberSince: string | null;
  };
  stats: {
    lessonsCompleted: number;
    lessonsTotal: number;
    xpEarned: number;
    minutesLearned: number;
    streakDays: number;
    challengesCompleted: number;
    certificationsEarned: number;
    badgesEarned: number;
  };
  continueLearning: {
    moduleId: string;
    moduleTitle: string;
    moduleSlug: string;
    moduleDescription: string;
    lessonId: string | null;
    lessonSlug: string | null;
    lessonTitle: string | null;
    completedLessons: number;
    totalLessons: number;
    progressPct: number;
  } | null;
  modules: DashboardModuleSummary[];
  recentActivity: DashboardActivity[];
};

export type AdminTableHealth = {
  name: string;
  status: "ok" | "error";
  count: number | null;
  latencyMs: number | null;
  error: string | null;
};

export type AdminLiveUser = {
  id: string;
  email: string | null;
  isAdmin: boolean;
  status: "live" | "away";
  lastSeenAt: string;
  idleSeconds: number;
};

export type AdminAuthUser = {
  id: string;
  email: string | null;
  isAdmin: boolean;
  confirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
};

export type AdminBuildInfo = {
  commit: string | null;
  commitShort: string | null;
  environment: string;
  startedAt: string;
  version: string;
  nodeVersion: string;
  uptimeSeconds: number;
  source: "render" | "vercel" | "cloudflare" | "git" | "unknown";
};

export type AdminOverview = {
  generatedAt: string;
  environment: string;
  curriculumSource: "code";
  api: {
    status: "operational";
    uptimeSeconds: number;
    nodeVersion: string;
    version: string;
    port: number;
    databaseConfigured: boolean;
  };
  database: {
    configured: boolean;
    reachable: boolean;
    host: string | null;
    latencyMs: number | null;
    tables: AdminTableHealth[];
    okTables: number;
    totalTables: number;
  };
  users: {
    total: number;
    confirmed: number;
    unconfirmed: number;
    admins: number;
    newLast24h: number;
    newLast7d: number;
    live: number;
    away: number;
  };
  liveUsers: AdminLiveUser[];
  recentUsers: AdminAuthUser[];
  curriculum: {
    modules: number;
    lessons: number;
  };
  build: AdminBuildInfo;
};

export type AdminUserRow = AdminAuthUser & {
  fullName: string | null;
  lessonsCompleted: number;
  challengesCompleted: number;
};

export type AdminUsersResult = {
  users: AdminUserRow[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  admins: number;
  search: string;
};

export type AdminAnalytics = {
  generatedAt: string;
  users: {
    total: number;
    confirmed: number;
    admins: number;
    active7d: number;
    active30d: number;
    new7d: number;
    new30d: number;
  };
  signupsByDay: { date: string; count: number }[];
  learning: {
    modulesTotal: number;
    lessonsTotal: number;
    progressRows: number;
    lessonsCompleted: number;
    learnersWithProgress: number;
    completionRatePct: number;
    challengesAttempted: number;
    challengesCompleted: number;
    certifications: number;
    badgesAwarded: number;
  };
  modules: {
    id: string;
    title: string;
    slug: string;
    lessons: number;
    completed: number;
    completionRatePct: number;
  }[];
  recentActivity: {
    userEmail: string | null;
    lessonTitle: string;
    completedAt: string;
  }[];
};

export type AdminLogEntry = {
  id: number;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  userId: string | null;
  email: string | null;
  message: string | null;
};

export type AdminSystem = {
  generatedAt: string;
  environment: string;
  api: AdminOverview["api"] & {
    startedAt: string;
    commit: string | null;
  };
  database: AdminOverview["database"];
  build: AdminBuildInfo;
  logs: {
    summary: {
      total: number;
      errors: number;
      lastErrorAt: string | null;
      logged: number;
      windowSize: number;
    };
    entries: AdminLogEntry[];
  };
  checks: {
    name: string;
    status: "ok" | "warn" | "error";
    detail: string;
  }[];
};

export type AdminEmailUserRow = {
  id: string;
  email: string | null;
  fullName: string | null;
  isAdmin: boolean;
  emailConfirmed: boolean;
  createdAt: string;
  welcomeEmailSentAt: string | null;
  progressEmailSentAt: string | null;
  completedLessons: number;
  totalLessons: number;
  completedChallenges: number;
  totalXp: number;
};

export type AdminEmailsData = {
  smtp: {
    configured: boolean;
    host: string | null;
    port: number;
    fromEmail: string | null;
    fromName: string;
  };
  summary: {
    totalUsers: number;
    welcomeSentCount: number;
    welcomePendingCount: number;
    progressSentCount: number;
    progressPendingCount: number;
  };
  users: AdminEmailUserRow[];
};

export type AdminCookieConsentRecord = {
  visitorId: string;
  userId: string | null;
  userEmail: string | null;
  essential: true;
  preferences: boolean;
  analytics: boolean;
  action: "accept_all" | "reject_non_essential" | "custom";
  policyVersion: string;
  updatedAt: string;
};

export type AdminCookieConsentsData = {
  summary: {
    total: number;
    acceptAll: number;
    rejectNonEssential: number;
    custom: number;
    preferencesEnabled: number;
    analyticsEnabled: number;
  };
  recent: AdminCookieConsentRecord[];
};
