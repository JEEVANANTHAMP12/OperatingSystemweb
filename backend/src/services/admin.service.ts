import { config } from "../config";
import { LESSON_XP } from "../lib/domain";
import { hasAdminRole } from "../middleware/admin";
import type { ModulesService } from "./modules.service";
import type { LessonsService } from "./lessons.service";
import type { PresenceService } from "./presence.service";
import type {
  RequestLogEntry,
  RequestLogService,
  RequestLogSummary,
} from "./request-log.service";
import type { SupabaseService } from "./supabase.service";

/** Tables that make up the application's data layer, in display order. */
export const MONITORED_TABLES = [
  "modules",
  "lessons",
  "profiles",
  "progress",
  "challenges",
  "user_challenge_progress",
  "certifications",
  "badges",
  "user_badges",
] as const;

const PROCESS_STARTED_AT = new Date().toISOString();
const DAY_MS = 24 * 60 * 60 * 1000;
/** Admin dashboards can share a slightly stale health snapshot between routes. */
const ADMIN_SNAPSHOT_TTL_MS = 10_000;

type AuthUserLike = {
  id?: string;
  email?: string | null;
  created_at?: string | null;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
  app_metadata?: Record<string, unknown> | null;
  role?: string | null;
};

type TableProbeResult = {
  items: TableHealth[];
  latencyMs: number | null;
};

type AuthUsersResult = {
  users: AuthUserLike[];
  ok: boolean;
};

type ProgressRow = {
  user_id: string;
  lesson_id: string;
  completed: boolean | null;
  completed_at: string | null;
};

type ChallengeProgressRow = {
  user_id: string;
  completed: boolean | null;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
};

export type TableHealth = {
  name: string;
  status: "ok" | "error";
  count: number | null;
  latencyMs: number | null;
  error: string | null;
};

export type LiveUser = {
  id: string;
  email: string | null;
  isAdmin: boolean;
  status: "live" | "away";
  lastSeenAt: string;
  idleSeconds: number;
};

export type AuthUserSummary = {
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
    tables: TableHealth[];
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
  liveUsers: LiveUser[];
  recentUsers: AuthUserSummary[];
  curriculum: {
    modules: number;
    lessons: number;
  };
  build: AdminBuildInfo;
};

export type AdminUserRow = AuthUserSummary & {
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
    summary: RequestLogSummary;
    entries: RequestLogEntry[];
  };
  checks: {
    name: string;
    status: "ok" | "warn" | "error";
    detail: string;
  }[];
};

function toAuthSummary(user: AuthUserLike): AuthUserSummary {
  return {
    id: user.id ?? "",
    email: user.email ?? null,
    isAdmin: hasAdminRole({
      id: user.id ?? "",
      email: user.email ?? null,
      role: user.role ?? null,
      userMetadata: {},
      appMetadata: user.app_metadata ?? {},
      token: "",
    }),
    confirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
    createdAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
  };
}

function toMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

function buildInfo(): AdminBuildInfo {
  const hasProcess = typeof process !== "undefined";
  const env: Record<string, string | undefined> = hasProcess ? process.env : {};
  const renderCommit = env.RENDER_GIT_COMMIT ?? null;
  const vercelCommit = env.VERCEL_GIT_COMMIT_SHA ?? null;
  const genericCommit = env.GIT_COMMIT ?? null;
  const commit = renderCommit ?? vercelCommit ?? genericCommit;
  const source: AdminBuildInfo["source"] = renderCommit
    ? "render"
    : vercelCommit
      ? "vercel"
      : genericCommit
        ? "git"
        : "unknown";

  return {
    commit,
    commitShort: commit ? commit.slice(0, 7) : null,
    environment: env.NODE_ENV ?? "development",
    startedAt: PROCESS_STARTED_AT,
    version: env.npm_package_version ?? "0.1.0",
    nodeVersion: hasProcess && typeof process.version === "string" ? process.version : "workers",
    uptimeSeconds: hasProcess && typeof process.uptime === "function" ? Math.round(process.uptime()) : 0,
    source,
  };
}

export type AdminRuntimeInfo = {
  supabaseUrl?: string | null;
  environment?: string;
  nodeVersion?: string;
  version?: string;
  port?: number;
  source?: AdminBuildInfo["source"];
  commit?: string | null;
  startedAtMs?: number;
};

export class AdminService {
  private readonly startedAtMs: number;
  private readonly startedAtIso: string;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly presence: PresenceService,
    private readonly modules: ModulesService,
    private readonly lessons: LessonsService,
    private readonly logs: RequestLogService,
    private readonly runtime: AdminRuntimeInfo = {},
  ) {
    this.startedAtMs = runtime.startedAtMs ?? Date.now();
    this.startedAtIso = new Date(this.startedAtMs).toISOString();
  }

  private resolveBuildInfo(): AdminBuildInfo {
    const base = buildInfo();
    const commit = this.runtime.commit ?? base.commit;
    return {
      commit,
      commitShort: commit ? commit.slice(0, 7) : null,
      environment: this.runtime.environment ?? base.environment,
      startedAt: this.runtime.startedAtMs ? this.startedAtIso : base.startedAt,
      version: this.runtime.version ?? base.version,
      nodeVersion: this.runtime.nodeVersion ?? base.nodeVersion,
      uptimeSeconds: this.runtime.startedAtMs
        ? Math.max(0, Math.round((Date.now() - this.startedAtMs) / 1000))
        : base.uptimeSeconds,
      source: this.runtime.source ?? base.source,
    };
  }

  private resolveSupabaseHost(): string | null {
    const url =
      this.runtime.supabaseUrl !== undefined
        ? this.runtime.supabaseUrl
        : config.supabaseUrl;
    if (!url) return null;
    try {
      return new URL(url).host;
    } catch {
      return null;
    }
  }

  private tableProbeCache: { at: number; value: TableProbeResult } | null = null;
  private tableProbeInflight: Promise<TableProbeResult> | null = null;
  private authUsersCache: { at: number; value: AuthUsersResult } | null = null;
  private authUsersInflight: Promise<AuthUsersResult> | null = null;

  /**
   * Prime the expensive health snapshot when a worker starts so the first
   * admin dashboard request does not pay for the table/auth probes.
   */
  warm(): void {
    void this.probeTables().catch(() => {
      // Warming is best-effort; requests will retry on demand.
    });
    void this.listAuthUsers().catch(() => {
      // Warming is best-effort; requests will retry on demand.
    });
  }

  private async probeTables(): Promise<TableProbeResult> {
    const cached = this.tableProbeCache;
    if (cached) {
      // Stale-while-revalidate: dashboards get an instant answer while the
      // snapshot refreshes in the background.
      if (Date.now() - cached.at >= ADMIN_SNAPSHOT_TTL_MS) {
        void this.refreshProbeTables().catch(() => {});
      }
      return cached.value;
    }
    return this.refreshProbeTables();
  }

  private refreshProbeTables(): Promise<TableProbeResult> {
    if (this.tableProbeInflight) return this.tableProbeInflight;

    this.tableProbeInflight = this.probeTablesUncached()
      .then((value) => {
        this.tableProbeCache = { at: Date.now(), value };
        return value;
      })
      .finally(() => {
        this.tableProbeInflight = null;
      });

    return this.tableProbeInflight;
  }

  private async listAuthUsers(): Promise<AuthUsersResult> {
    const cached = this.authUsersCache;
    if (cached) {
      if (Date.now() - cached.at >= ADMIN_SNAPSHOT_TTL_MS) {
        void this.refreshAuthUsers().catch(() => {});
      }
      return cached.value;
    }
    return this.refreshAuthUsers();
  }

  private refreshAuthUsers(): Promise<AuthUsersResult> {
    if (this.authUsersInflight) return this.authUsersInflight;

    this.authUsersInflight = this.listAuthUsersUncached()
      .then((value) => {
        this.authUsersCache = { at: Date.now(), value };
        return value;
      })
      .finally(() => {
        this.authUsersInflight = null;
      });

    return this.authUsersInflight;
  }

  async getOverview(): Promise<AdminOverview> {
    const [tables, auth] = await Promise.all([
      this.probeTables(),
      this.listAuthUsers(),
    ]);

    const now = Date.now();
    const liveUsers: LiveUser[] = this.presence.list(now).map((entry) => ({
      id: entry.id,
      email: entry.email,
      isAdmin: entry.isAdmin,
      status: now - entry.lastSeenMs <= 90_000 ? "live" : "away",
      lastSeenAt: entry.lastSeenAt,
      idleSeconds: Math.max(0, Math.round((now - entry.lastSeenMs) / 1000)),
    }));

    const presenceSummary = this.presence.summary(now);
    const authUsers = auth.users.map(toAuthSummary);
    const dayAgo = now - DAY_MS;
    const weekAgo = now - 7 * DAY_MS;

    const okTables = tables.items.filter((t) => t.status === "ok").length;

    const host = this.resolveSupabaseHost();
    const build = this.resolveBuildInfo();

    const modulesTable = tables.items.find((t) => t.name === "modules");
    const lessonsTable = tables.items.find((t) => t.name === "lessons");
    const moduleCount =
      modulesTable?.status === "ok" &&
      typeof modulesTable.count === "number" &&
      modulesTable.count > 0
        ? modulesTable.count
        : this.modules.findAll().length;
    const lessonCount =
      lessonsTable?.status === "ok" &&
      typeof lessonsTable.count === "number" &&
      lessonsTable.count > 0
        ? lessonsTable.count
        : this.lessons.findAll().length;

    return {
      generatedAt: new Date().toISOString(),
      environment: build.environment,
      curriculumSource: "code",
      api: {
        status: "operational",
        uptimeSeconds: build.uptimeSeconds,
        nodeVersion: build.nodeVersion,
        version: build.version,
        port: this.runtime.port ?? config.port,
        databaseConfigured: this.supabase.isAdminConfigured,
      },
      database: {
        configured: this.supabase.isAdminConfigured,
        reachable: okTables > 0 || auth.ok,
        host,
        latencyMs: tables.latencyMs,
        tables: tables.items,
        okTables,
        totalTables: tables.items.length,
      },
      users: {
        total: authUsers.length,
        confirmed: authUsers.filter((u) => u.confirmed).length,
        unconfirmed: authUsers.filter((u) => !u.confirmed).length,
        admins: authUsers.filter((u) => u.isAdmin).length,
        newLast24h: authUsers.filter((u) => {
          const ms = toMs(u.createdAt);
          return ms !== null && ms >= dayAgo;
        }).length,
        newLast7d: authUsers.filter((u) => {
          const ms = toMs(u.createdAt);
          return ms !== null && ms >= weekAgo;
        }).length,
        live: presenceSummary.live,
        away: presenceSummary.away,
      },
      liveUsers,
      recentUsers: [...authUsers]
        .sort((a, b) => (toMs(b.createdAt) ?? 0) - (toMs(a.createdAt) ?? 0))
        .slice(0, 6),
      curriculum: {
        modules: moduleCount,
        lessons: lessonCount,
      },
      build,
    };
  }

  async getUsers(options: {
    search?: string;
    page?: number;
    perPage?: number;
  }): Promise<AdminUsersResult> {
    const search = (options.search ?? "").trim().toLowerCase();
    const page = Math.max(1, options.page ?? 1);
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 20));

    const [{ users: rawUsers }, profiles] = await Promise.all([
      this.listAuthUsers(),
      this.fetchProfiles(),
    ]);

    const nameById = new Map(profiles.map((p) => [p.id, p.full_name]));

    const filteredUsers = rawUsers
      .map((user) => {
        const summary = toAuthSummary(user);
        return {
          ...summary,
          fullName: nameById.get(summary.id) ?? null,
        };
      })
      .filter((user) => {
        if (!search) return true;
        return (
          (user.email ?? "").toLowerCase().includes(search) ||
          (user.fullName ?? "").toLowerCase().includes(search)
        );
      })
      .sort((a, b) => (toMs(b.createdAt) ?? 0) - (toMs(a.createdAt) ?? 0));

    const total = filteredUsers.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const clampedPage = Math.min(page, totalPages);
    const start = (clampedPage - 1) * perPage;
    const pageUsers = filteredUsers.slice(start, start + perPage);

    const countsByUser = await this.fetchUserProgressCounts(
      pageUsers.map((u) => u.id).filter(Boolean),
    );

    return {
      users: pageUsers.map((user) => {
        const counts = countsByUser.get(user.id);
        return {
          ...user,
          lessonsCompleted: counts?.lessonsCompleted ?? 0,
          challengesCompleted: counts?.challengesCompleted ?? 0,
        };
      }),
      total,
      page: clampedPage,
      perPage,
      totalPages,
      admins: filteredUsers.filter((user) => user.isAdmin).length,
      search: options.search ?? "",
    };
  }

  async setUserRole(
    actorId: string,
    userId: string,
    makeAdmin: boolean,
  ): Promise<{ id: string; email: string | null; isAdmin: boolean }> {
    if (!this.supabase.isAdminConfigured) {
      throw new Error("Service role key is not configured.");
    }
    if (actorId === userId && !makeAdmin) {
      throw new Error("You cannot remove your own admin role.");
    }

    const client = this.supabase.getAdminClient();

    const { data, error } = await client.auth.admin.getUserById(userId);
    if (error || !data.user) {
      throw new Error(error?.message ?? "User not found.");
    }

    const appMetadata: Record<string, unknown> = {
      ...(data.user.app_metadata ?? {}),
    };

    if (makeAdmin) {
      appMetadata.role = "admin";
    } else {
      // GoTrue merges `app_metadata` into the existing JSON, so the key has to
      // be explicitly nulled (deleting it here would leave the old value).
      appMetadata.role = null;
      if (Array.isArray(appMetadata.roles)) {
        appMetadata.roles = appMetadata.roles.filter((role) => role !== "admin");
      }
    }

    const { data: updated, error: updateError } =
      await client.auth.admin.updateUserById(userId, {
        app_metadata: appMetadata,
      });

    if (updateError) {
      throw new Error(updateError.message);
    }

    const updatedUser = updated.user;

    return {
      id: userId,
      email: updatedUser?.email ?? data.user.email ?? null,
      isAdmin: updatedUser
        ? hasAdminRole({
            id: updatedUser.id,
            email: updatedUser.email ?? null,
            role: updatedUser.role ?? null,
            userMetadata: updatedUser.user_metadata ?? {},
            appMetadata: updatedUser.app_metadata ?? {},
            token: "",
          })
        : makeAdmin,
    };
  }

  async getAnalytics(): Promise<AdminAnalytics> {
    const [auth, modules, lessons, summaryRpc] = await Promise.all([
      this.listAuthUsers(),
      this.fetchModules(),
      this.fetchLessons(),
      this.fetchLearningSummaryRpc(),
    ]);

    const now = Date.now();
    const users = auth.users.map(toAuthSummary);
    const emails = new Map(users.map((u) => [u.id, u.email]));
    const active7d = users.filter((user) => {
      const ms = toMs(user.lastSignInAt);
      return ms !== null && ms >= now - 7 * DAY_MS;
    }).length;
    const active30d = users.filter((user) => {
      const ms = toMs(user.lastSignInAt);
      return ms !== null && ms >= now - 30 * DAY_MS;
    }).length;
    const new7d = users.filter((user) => {
      const ms = toMs(user.createdAt);
      return ms !== null && ms >= now - 7 * DAY_MS;
    }).length;
    const new30d = users.filter((user) => {
      const ms = toMs(user.createdAt);
      return ms !== null && ms >= now - 30 * DAY_MS;
    }).length;

    // Signups for the last 30 days, oldest first.
    const signupsByDay: { date: string; count: number }[] = [];
    const signupBuckets = new Map<string, number>();
    for (const user of users) {
      const ms = toMs(user.createdAt);
      if (ms === null) continue;
      const date = new Date(ms).toISOString().slice(0, 10);
      signupBuckets.set(date, (signupBuckets.get(date) ?? 0) + 1);
    }
    for (let offset = 29; offset >= 0; offset -= 1) {
      const date = new Date(now - offset * DAY_MS).toISOString().slice(0, 10);
      signupsByDay.push({ date, count: signupBuckets.get(date) ?? 0 });
    }

    const possibleCompletions = users.length * lessons.length;

    if (summaryRpc) {
      const completedByModule = new Map<string, number>(
        summaryRpc.module_completions.map((m) => [m.module_id, m.completed]),
      );
      const moduleStats = modules
        .map((mod) => {
          const moduleLessons = lessons.filter((l) => l.module_id === mod.id);
          const completed = completedByModule.get(mod.id) ?? 0;
          const possible = users.length * moduleLessons.length;
          return {
            id: mod.id,
            title: mod.title,
            slug: mod.slug,
            lessons: moduleLessons.length,
            completed,
            completionRatePct: pct(completed, possible),
          };
        })
        .sort((a, b) => a.title.localeCompare(b.title));

      return {
        generatedAt: new Date().toISOString(),
        users: {
          total: users.length,
          confirmed: users.filter((u) => u.confirmed).length,
          admins: users.filter((u) => u.isAdmin).length,
          active7d,
          active30d,
          new7d,
          new30d,
        },
        signupsByDay,
        learning: {
          modulesTotal: modules.length,
          lessonsTotal: lessons.length,
          progressRows: summaryRpc.progress_rows,
          lessonsCompleted: summaryRpc.lessons_completed,
          learnersWithProgress: summaryRpc.learners_with_progress,
          completionRatePct: pct(
            summaryRpc.lessons_completed,
            possibleCompletions,
          ),
          challengesAttempted: summaryRpc.challenges_attempted,
          challengesCompleted: summaryRpc.challenges_completed,
          certifications: summaryRpc.certifications,
          badgesAwarded: summaryRpc.badges_awarded,
        },
        modules: moduleStats,
        recentActivity: summaryRpc.recent_activity.map((act) => ({
          userEmail: emails.get(act.user_id) ?? null,
          lessonTitle: act.lesson_title ?? "Unknown lesson",
          completedAt: act.completed_at,
        })),
      };
    }

    const [progress, challengeProgress, certifications, badgesAwarded] =
      await Promise.all([
        this.fetchProgress(),
        this.fetchChallengeProgress(),
        this.countRows("certifications"),
        this.countRows("user_badges"),
      ]);

    const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
    const completedRows = progress.filter((row) => row.completed);
    const completedByModule = new Map<string, number>();
    for (const row of completedRows) {
      const lesson = lessonsById.get(row.lesson_id);
      if (!lesson) continue;
      completedByModule.set(
        lesson.module_id,
        (completedByModule.get(lesson.module_id) ?? 0) + 1,
      );
    }

    const moduleStats = modules
      .map((mod) => {
        const moduleLessons = lessons.filter((l) => l.module_id === mod.id);
        const completed = completedByModule.get(mod.id) ?? 0;
        const possible = users.length * moduleLessons.length;
        return {
          id: mod.id,
          title: mod.title,
          slug: mod.slug,
          lessons: moduleLessons.length,
          completed,
          completionRatePct: pct(completed, possible),
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));

    const recentActivity = [...completedRows]
      .filter((row) => row.completed_at)
      .sort(
        (a, b) =>
          (toMs(b.completed_at) ?? 0) - (toMs(a.completed_at) ?? 0),
      )
      .slice(0, 8)
      .map((row) => ({
        userEmail: emails.get(row.user_id) ?? null,
        lessonTitle: lessonsById.get(row.lesson_id)?.title ?? "Unknown lesson",
        completedAt: row.completed_at as string,
      }));

    const learnersWithProgress = new Set(progress.map((row) => row.user_id)).size;

    return {
      generatedAt: new Date().toISOString(),
      users: {
        total: users.length,
        confirmed: users.filter((u) => u.confirmed).length,
        admins: users.filter((u) => u.isAdmin).length,
        active7d,
        active30d,
        new7d,
        new30d,
      },
      signupsByDay,
      learning: {
        modulesTotal: modules.length,
        lessonsTotal: lessons.length,
        progressRows: progress.length,
        lessonsCompleted: completedRows.length,
        learnersWithProgress,
        completionRatePct: pct(completedRows.length, possibleCompletions),
        challengesAttempted: challengeProgress.length,
        challengesCompleted: challengeProgress.filter((r) => r.completed).length,
        certifications,
        badgesAwarded,
      },
      modules: moduleStats,
      recentActivity,
    };
  }

  async getSystem(): Promise<AdminSystem> {
    const [tables, auth] = await Promise.all([
      this.probeTables(),
      this.listAuthUsers(),
    ]);

    const host = this.resolveSupabaseHost();
    const build = this.resolveBuildInfo();

    const okTables = tables.items.filter((t) => t.status === "ok").length;
    const logsSummary = this.logs.summary();

    const checks: AdminSystem["checks"] = [
      {
        name: "API process",
        status: "ok",
        detail: `Running for ${build.uptimeSeconds}s on Node ${build.nodeVersion}`,
      },
      {
        name: "Service role key",
        status: this.supabase.isAdminConfigured ? "ok" : "error",
        detail: this.supabase.isAdminConfigured
          ? "Configured — admin queries enabled"
          : "Missing — database probes are disabled",
      },
      {
        name: "Supabase database",
        status: !this.supabase.isAdminConfigured
          ? "error"
          : okTables === tables.items.length
            ? "ok"
            : okTables > 0
              ? "warn"
              : "error",
        detail: `${okTables}/${tables.items.length} tables reachable`,
      },
      {
        name: "Auth admin API",
        status: auth.ok ? "ok" : "error",
        detail: auth.ok
          ? `${auth.users.length} accounts readable`
          : "Could not list auth users",
      },
      {
        name: "Recent errors",
        status:
          logsSummary.errors === 0
            ? "ok"
            : logsSummary.errors <= 5
              ? "warn"
              : "error",
        detail:
          logsSummary.errors === 0
            ? "No failed API calls recorded"
            : `${logsSummary.errors} failed request(s) since start`,
      },
    ];

    return {
      generatedAt: new Date().toISOString(),
      environment: build.environment,
      api: {
        status: "operational",
        uptimeSeconds: build.uptimeSeconds,
        nodeVersion: build.nodeVersion,
        version: build.version,
        port: this.runtime.port ?? config.port,
        databaseConfigured: this.supabase.isAdminConfigured,
        startedAt: build.startedAt,
        commit: build.commit,
      },
      database: {
        configured: this.supabase.isAdminConfigured,
        reachable: okTables > 0 || auth.ok,
        host,
        latencyMs: tables.latencyMs,
        tables: tables.items,
        okTables,
        totalTables: tables.items.length,
      },
      build,
      logs: {
        summary: logsSummary,
        entries: this.logs.list(60),
      },
      checks,
    };
  }

  // -------------------------------------------------------------------------
  // Data helpers
  // -------------------------------------------------------------------------

  private async probeTablesUncached(): Promise<TableProbeResult> {
    if (!this.supabase.isAdminConfigured) {
      return {
        items: MONITORED_TABLES.map((name) => ({
          name,
          status: "error" as const,
          count: null,
          latencyMs: null,
          error: "Service role key is not configured.",
        })),
        latencyMs: null,
      };
    }

    const client = this.supabase.getAdminClient();
    const startedAt = Date.now();

    const items = await Promise.all(
      MONITORED_TABLES.map(async (name): Promise<TableHealth> => {
        const tableStartedAt = Date.now();
        try {
          const { count, error } = await client
            .from(name)
            .select("*", { count: "exact", head: true });

          if (error) {
            return {
              name,
              status: "error",
              count: null,
              latencyMs: Date.now() - tableStartedAt,
              error: error.message,
            };
          }

          return {
            name,
            status: "ok",
            count: count ?? 0,
            latencyMs: Date.now() - tableStartedAt,
            error: null,
          };
        } catch (error) {
          return {
            name,
            status: "error",
            count: null,
            latencyMs: Date.now() - tableStartedAt,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    );

    return { items, latencyMs: Date.now() - startedAt };
  }

  private async listAuthUsersUncached(): Promise<AuthUsersResult> {
    if (!this.supabase.isAdminConfigured) {
      return { users: [], ok: false };
    }

    try {
      const adminAuth = this.supabase.getAdminClient().auth.admin;
      const allUsers: AuthUserLike[] = [];
      const perPage = 1000;
      const maxPages = 20;

      for (let page = 1; page <= maxPages; page += 1) {
        const { data, error } = await adminAuth.listUsers({ page, perPage });
        if (error) {
          return page === 1
            ? { users: [], ok: false }
            : { users: allUsers, ok: true };
        }

        const batch = Array.isArray(data)
          ? (data as AuthUserLike[])
          : ((data?.users ?? []) as AuthUserLike[]);
        allUsers.push(...batch);
        if (batch.length < perPage) break;
      }

      return { users: allUsers, ok: true };
    } catch {
      return { users: [], ok: false };
    }
  }

  private async fetchUserProgressCounts(
    userIds: string[],
  ): Promise<Map<string, { lessonsCompleted: number; challengesCompleted: number }>> {
    const result = new Map<
      string,
      { lessonsCompleted: number; challengesCompleted: number }
    >();
    if (!this.supabase.isAdminConfigured || userIds.length === 0) {
      return result;
    }

    const client = this.supabase.getAdminClient();
    try {
      const { data, error } = await client.rpc("admin_user_progress_counts", {
        target_user_ids: userIds,
      });
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<{
          user_id: string;
          lessons_completed: number;
          challenges_completed: number;
        }>) {
          result.set(row.user_id, {
            lessonsCompleted: Number(row.lessons_completed) || 0,
            challengesCompleted: Number(row.challenges_completed) || 0,
          });
        }
        return result;
      }
    } catch {
      // Fall back to scoped `.in()` queries if migration RPC is not yet deployed.
    }

    const [progRes, chalRes] = await Promise.all([
      client
        .from("progress")
        .select("user_id")
        .in("user_id", userIds)
        .eq("completed", true),
      client
        .from("user_challenge_progress")
        .select("user_id")
        .in("user_id", userIds)
        .eq("completed", true),
    ]);

    for (const row of (progRes.data ?? []) as { user_id: string }[]) {
      const entry = result.get(row.user_id) ?? {
        lessonsCompleted: 0,
        challengesCompleted: 0,
      };
      entry.lessonsCompleted += 1;
      result.set(row.user_id, entry);
    }
    for (const row of (chalRes.data ?? []) as { user_id: string }[]) {
      const entry = result.get(row.user_id) ?? {
        lessonsCompleted: 0,
        challengesCompleted: 0,
      };
      entry.challengesCompleted += 1;
      result.set(row.user_id, entry);
    }
    return result;
  }

  private async fetchLearningSummaryRpc(): Promise<{
    progress_rows: number;
    lessons_completed: number;
    learners_with_progress: number;
    challenges_attempted: number;
    challenges_completed: number;
    certifications: number;
    badges_awarded: number;
    module_completions: { module_id: string; completed: number }[];
    recent_activity: {
      user_id: string;
      lesson_title: string;
      completed_at: string;
    }[];
  } | null> {
    if (!this.supabase.isAdminConfigured) return null;
    try {
      const { data, error } = await this.supabase
        .getAdminClient()
        .rpc("admin_learning_summary");
      if (error || !data || typeof data !== "object") return null;
      return data as any;
    } catch {
      return null;
    }
  }

  private async fetchProfiles(): Promise<ProfileRow[]> {
    const data = await this.safeSelect<ProfileRow>("profiles", "id, full_name");
    return data;
  }

  private async fetchProgress(): Promise<ProgressRow[]> {
    const data = await this.safeSelect<ProgressRow>(
      "progress",
      "user_id, lesson_id, completed, completed_at",
    );
    return data;
  }

  private async fetchChallengeProgress(): Promise<ChallengeProgressRow[]> {
    const data = await this.safeSelect<ChallengeProgressRow>(
      "user_challenge_progress",
      "user_id, completed",
    );
    return data;
  }

  private async fetchModules(): Promise<
    { id: string; title: string; slug: string }[]
  > {
    return this.safeSelect("modules", "id, title, slug");
  }

  private async fetchLessons(): Promise<
    { id: string; module_id: string; title: string }[]
  > {
    return this.safeSelect("lessons", "id, module_id, title");
  }

  private async countRows(table: string): Promise<number> {
    if (!this.supabase.isAdminConfigured) return 0;
    try {
      const { count } = await this.supabase
        .getAdminClient()
        .from(table)
        .select("*", { count: "exact", head: true });
      return count ?? 0;
    } catch {
      return 0;
    }
  }

  private async safeSelect<T>(
    table: string,
    columns: string,
  ): Promise<T[]> {
    if (!this.supabase.isAdminConfigured) return [];
    try {
      const { data, error } = await this.supabase
        .getAdminClient()
        .from(table)
        .select(columns)
        .limit(10_000);
      if (error) return [];
      return (data ?? []) as T[];
    } catch {
      return [];
    }
  }

  async getEmailUsers(): Promise<{
    users: AdminEmailUserRow[];
    summary: {
      totalUsers: number;
      welcomeSentCount: number;
      welcomePendingCount: number;
      progressSentCount: number;
      progressPendingCount: number;
    };
  }> {
    const [authResult, profiles, lessonProgress, challengeProgress, challengeDefs] =
      await Promise.all([
        this.listAuthUsers(),
        this.safeSelect<{
          id: string;
          full_name: string | null;
          welcome_email_sent_at: string | null;
          progress_started_email_sent_at: string | null;
        }>(
          "profiles",
          "id, full_name, welcome_email_sent_at, progress_started_email_sent_at",
        ),
        this.safeSelect<{
          user_id: string;
          completed: boolean;
        }>("progress", "user_id, completed"),
        this.safeSelect<{
          user_id: string;
          challenge_id: string;
          completed: boolean;
        }>("user_challenge_progress", "user_id, challenge_id, completed"),
        this.safeSelect<{
          id: string;
          xp_points: number | null;
        }>("challenges", "id, xp_points"),
      ]);

    const totalLessons = this.lessons.findAll().length || 39;
    const challengeXpById = new Map(
      challengeDefs.map((c) => [c.id, c.xp_points ?? LESSON_XP]),
    );

    const lessonsCountByUser = new Map<string, number>();
    for (const row of lessonProgress) {
      if (!row.completed) continue;
      lessonsCountByUser.set(
        row.user_id,
        (lessonsCountByUser.get(row.user_id) ?? 0) + 1,
      );
    }

    const challengesCountByUser = new Map<string, number>();
    const challengeXpByUser = new Map<string, number>();
    for (const row of challengeProgress) {
      if (!row.completed) continue;
      challengesCountByUser.set(
        row.user_id,
        (challengesCountByUser.get(row.user_id) ?? 0) + 1,
      );
      challengeXpByUser.set(
        row.user_id,
        (challengeXpByUser.get(row.user_id) ?? 0) +
          (challengeXpById.get(row.challenge_id) ?? LESSON_XP),
      );
    }

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const rows: AdminEmailUserRow[] = authResult.users
      .filter((u): u is typeof u & { id: string } => typeof u.id === "string")
      .map((u) => {
        const p = profileMap.get(u.id);
        const isAdmin =
          u.app_metadata?.role === "admin" ||
          (Array.isArray(u.app_metadata?.roles) &&
            u.app_metadata.roles.includes("admin"));
        const completedLessons = lessonsCountByUser.get(u.id) ?? 0;
        const completedChallenges = challengesCountByUser.get(u.id) ?? 0;
        const totalXp =
          completedLessons * LESSON_XP + (challengeXpByUser.get(u.id) ?? 0);

        return {
          id: u.id,
          email: u.email ?? null,
          fullName: p?.full_name ?? null,
          isAdmin,
          emailConfirmed: Boolean(u.email_confirmed_at),
          createdAt: u.created_at ?? "",
          welcomeEmailSentAt: p?.welcome_email_sent_at ?? null,
          progressEmailSentAt: p?.progress_started_email_sent_at ?? null,
          completedLessons,
          totalLessons,
          completedChallenges,
          totalXp,
        };
      })
      .sort(
        (a, b) =>
          (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
      );

    const welcomeSentCount = rows.filter((r) => Boolean(r.welcomeEmailSentAt)).length;
    const progressSentCount = rows.filter((r) => Boolean(r.progressEmailSentAt)).length;
    const progressPendingCount = rows.filter(
      (r) =>
        !r.isAdmin &&
        !r.progressEmailSentAt &&
        (r.completedLessons > 0 || r.completedChallenges > 0),
    ).length;

    return {
      users: rows,
      summary: {
        totalUsers: rows.length,
        welcomeSentCount,
        welcomePendingCount: rows.length - welcomeSentCount,
        progressSentCount,
        progressPendingCount,
      },
    };
  }
}
