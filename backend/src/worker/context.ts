import { AdminService } from "../services/admin.service";
import { BadgesService } from "../services/badges.service";
import { createCacheStore } from "../services/cache.service";
import { CertificationsService } from "../services/certifications.service";
import { ChallengesService } from "../services/challenges.service";
import { DashboardService } from "../services/dashboard.service";
import { EmailService, OnboardingEmailService } from "../services/email.service";
import { LessonsService } from "../services/lessons.service";
import { ModulesService } from "../services/modules.service";
import { PresenceService } from "../services/presence.service";
import { CookieConsentService } from "../services/privacy.service";
import { ProgressService } from "../services/progress.service";
import { RequestLogService } from "../services/request-log.service";
import { SupabaseService } from "../services/supabase.service";
import {
  createTokenVerifier,
  type TokenVerifier,
} from "../services/token-verifier";
import { UsersService } from "../services/users.service";
import { createWorkerRateLimiter } from "./rate-limit";

export type WorkerSecretEnv = {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_JWT_SECRET?: string;
  EMAIL_WEBHOOK_URL?: string;
  EMAIL_WEBHOOK_SECRET?: string;
  EMAIL_FROM_EMAIL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
};

export type WorkerEnv = Omit<Env, keyof WorkerSecretEnv> & WorkerSecretEnv;

export type WorkerConfig = {
  environment: string;
  forceHttps: boolean;
  appUrl: string;
  corsOrigins: string[];
  allowedHosts: string[];
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  supabaseServiceRoleKey: string | null;
  supabaseJwtSecret: string | null;
  emailWebhookUrl: string | null;
  emailWebhookSecret: string | null;
  emailFromEmail: string | null;
  resendApiKey: string | null;
  resendFromEmail: string | null;
  emailFromName: string;
  versionId: string | null;
  rateLimit: {
    enabled: boolean;
    windowMs: number;
    globalMax: number;
    authMax: number;
    writeMax: number;
    healthMax: number;
  };
};

export type WorkerServices = {
  config: WorkerConfig;
  supabase: SupabaseService;
  tokenVerifier: TokenVerifier;
  rateLimiter: ReturnType<typeof createWorkerRateLimiter>;
  modules: ModulesService;
  lessons: LessonsService;
  users: UsersService;
  progress: ProgressService;
  dashboard: DashboardService;
  challenges: ChallengesService;
  certifications: CertificationsService;
  badges: BadgesService;
  emailService: EmailService;
  onboardingEmails: OnboardingEmailService;
  presence: PresenceService;
  cookieConsents: CookieConsentService;
  requestLogs: RequestLogService;
  admin: AdminService;
  adminRoleCache: Map<string, { isAdmin: boolean; expiresAt: number }>;
  adminRoleInflight: Map<
    string,
    Promise<
      | { status: "ok"; isAdmin: boolean }
      | { status: "not_found" }
      | { status: "unavailable" }
    >
  >;
};

function optionalValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return fallback;
}

export function resolveWorkerConfig(env: WorkerEnv): WorkerConfig {
  const environment = optionalValue(env.ENVIRONMENT) ?? "production";
  const isProd = environment === "production";
  const corsOrigins = (env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowedHosts = (optionalValue(env.API_PUBLIC_HOSTS) ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  return {
    environment,
    forceHttps: parseBool(env.FORCE_HTTPS, isProd),
    appUrl: (
      optionalValue(env.APP_URL) ?? "https://operatingsystemlearn.vercel.app"
    ).replace(/\/+$/, ""),
    corsOrigins:
      corsOrigins.length > 0
        ? corsOrigins
        : isProd
          ? ["https://operatingsystemlearn.vercel.app"]
          : ["https://operatingsystemlearn.vercel.app", "http://localhost:3000"],
    allowedHosts,
    supabaseUrl: optionalValue(env.SUPABASE_URL),
    supabaseAnonKey: optionalValue(env.SUPABASE_ANON_KEY),
    supabaseServiceRoleKey: optionalValue(env.SUPABASE_SERVICE_ROLE_KEY),
    supabaseJwtSecret: optionalValue(env.SUPABASE_JWT_SECRET),
    emailWebhookUrl: optionalValue(env.EMAIL_WEBHOOK_URL),
    emailWebhookSecret: optionalValue(env.EMAIL_WEBHOOK_SECRET),
    emailFromEmail: optionalValue(env.EMAIL_FROM_EMAIL),
    resendApiKey: optionalValue(env.RESEND_API_KEY),
    resendFromEmail: optionalValue(env.RESEND_FROM_EMAIL),
    emailFromName: optionalValue(env.EMAIL_FROM_NAME) ?? "OS.learn",
    versionId: optionalValue(env.CF_VERSION_METADATA?.id),
    rateLimit: {
      enabled: parseBool(env.RATE_LIMIT_ENABLED, true),
      windowMs: positiveInt(env.RATE_LIMIT_WINDOW_MS, 60_000),
      globalMax: positiveInt(env.RATE_LIMIT_GLOBAL, 300),
      authMax: positiveInt(env.RATE_LIMIT_AUTH, 30),
      writeMax: positiveInt(env.RATE_LIMIT_WRITE, 60),
      healthMax: positiveInt(env.RATE_LIMIT_HEALTH, 120),
    },
  };
}

export function createWorkerServices(config: WorkerConfig): WorkerServices {
  const cache = createCacheStore(500);
  const supabase = new SupabaseService({
    supabaseUrl: config.supabaseUrl,
    supabaseAnonKey: config.supabaseAnonKey,
    supabaseServiceRoleKey: config.supabaseServiceRoleKey,
  });

  const tokenVerifier = createTokenVerifier({
    issuer: config.supabaseUrl
      ? `${config.supabaseUrl.replace(/\/$/, "")}/auth/v1`
      : null,
    secret: config.supabaseJwtSecret,
  });

  const rateLimiter = createWorkerRateLimiter({
    ...config.rateLimit,
    tokenVerifier,
  });

  const modules = new ModulesService();
  const lessons = new LessonsService();
  const users = new UsersService(supabase);
  const progress = new ProgressService(supabase, lessons, cache);
  const dashboard = new DashboardService(supabase, cache);
  const challenges = new ChallengesService(supabase, cache);
  const certifications = new CertificationsService(supabase, lessons);
  const badges = new BadgesService(supabase);

  const emailService = new EmailService({
    appUrl: config.appUrl,
    webhook: {
      url: config.emailWebhookUrl,
      secret: config.emailWebhookSecret,
      fromEmail: config.emailFromEmail,
      fromName: config.emailFromName,
    },
    resend: {
      apiKey: config.resendApiKey,
      fromEmail: config.resendFromEmail,
      fromName: config.emailFromName,
    },
  });
  const onboardingEmails = new OnboardingEmailService(supabase, emailService);
  const presence = new PresenceService();
  const cookieConsents = new CookieConsentService(supabase);
  const requestLogs = new RequestLogService();
  const admin = new AdminService(
    supabase,
    presence,
    modules,
    lessons,
    requestLogs,
    {
      supabaseUrl: config.supabaseUrl,
      environment: config.environment,
      nodeVersion: "cloudflare-workers",
      version: "1.0.0",
      port: 443,
      source: "cloudflare",
      commit: config.versionId,
      startedAtMs: Date.now(),
    },
  );

  return {
    config,
    supabase,
    tokenVerifier,
    rateLimiter,
    modules,
    lessons,
    users,
    progress,
    dashboard,
    challenges,
    certifications,
    badges,
    emailService,
    onboardingEmails,
    presence,
    cookieConsents,
    requestLogs,
    admin,
    adminRoleCache: new Map(),
    adminRoleInflight: new Map(),
  };
}

let cachedFingerprint: string | null = null;
let cachedServices: WorkerServices | null = null;

function fingerprintOf(config: WorkerConfig): string {
  return JSON.stringify([
    config.environment,
    config.forceHttps,
    config.appUrl,
    config.corsOrigins,
    config.allowedHosts,
    config.supabaseUrl,
    config.supabaseAnonKey,
    config.supabaseServiceRoleKey,
    config.supabaseJwtSecret,
    config.emailWebhookUrl,
    config.emailWebhookSecret,
    config.emailFromEmail,
    config.resendApiKey,
    config.resendFromEmail,
    config.emailFromName,
    config.versionId,
    config.rateLimit,
  ]);
}

/**
 * Best-effort isolate-level service cache so in-memory presence, logs, caches,
 * and rate limits persist while the Worker isolate stays warm, while recreating
 * cleanly whenever bindings or env vars change.
 */
export function getIsolateServices(env: WorkerEnv): WorkerServices {
  const config = resolveWorkerConfig(env);
  const fingerprint = fingerprintOf(config);
  if (cachedServices && cachedFingerprint === fingerprint) {
    return cachedServices;
  }

  const created = createWorkerServices(config);
  cachedFingerprint = fingerprint;
  cachedServices = created;
  return created;
}
