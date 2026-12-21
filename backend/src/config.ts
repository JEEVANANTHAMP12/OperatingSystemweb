import dotenv from "dotenv";

if (typeof process !== "undefined" && process.versions?.node) {
  dotenv.config();
}

function optionalEnv(key: string): string | null {
  const value = process.env[key]?.trim();
  return value ? value : null;
}

function positiveInt(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function optionalBool(key: string): boolean | null {
  const value = process.env[key]?.trim().toLowerCase();
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return null;
}

export const config = {
  port: positiveInt("PORT", 3001),
  forceHttps: optionalBool("FORCE_HTTPS") ?? process.env.NODE_ENV === "production",
  trustProxy:
    optionalBool("TRUST_PROXY_HEADERS") ??
    Boolean(
      process.env.RENDER ||
        process.env.RENDER_EXTERNAL_HOSTNAME ||
        process.env.NODE_ENV === "production",
    ),
  allowedHosts: (() => {
    const hosts = (process.env.API_PUBLIC_HOSTS ?? "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    const renderHost = process.env.RENDER_EXTERNAL_HOSTNAME?.trim().toLowerCase();
    if (renderHost && !hosts.includes(renderHost)) {
      hosts.push(renderHost);
    }
    return hosts;
  })(),
  // Default to a single worker so in-memory presence, logs, and caches stay
  // consistent across requests; opt into clustering via WEB_CONCURRENCY > 1.
  webConcurrency: positiveInt("WEB_CONCURRENCY", 1),
  rateLimit: {
    enabled: (process.env.RATE_LIMIT_ENABLED ?? "true").toLowerCase() !== "false",
    windowMs: positiveInt("RATE_LIMIT_WINDOW_MS", 60_000),
    globalMax: positiveInt("RATE_LIMIT_GLOBAL", 300),
    authMax: positiveInt("RATE_LIMIT_AUTH", 30),
    writeMax: positiveInt("RATE_LIMIT_WRITE", 60),
    healthMax: positiveInt("RATE_LIMIT_HEALTH", 120),
  },
  supabaseUrl: optionalEnv("SUPABASE_URL"),
  supabaseAnonKey: optionalEnv("SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: optionalEnv("SUPABASE_SERVICE_ROLE_KEY"),
  supabaseJwtSecret: optionalEnv("SUPABASE_JWT_SECRET"),
  appUrl: (optionalEnv("APP_URL") ?? "https://operatingsystemlearn.vercel.app").replace(
    /\/+$/,
    "",
  ),
  smtp: {
    host: optionalEnv("SMTP_HOST"),
    port: positiveInt("SMTP_PORT", 465),
    user: optionalEnv("SMTP_USER"),
    pass: optionalEnv("SMTP_PASS"),
    fromEmail: optionalEnv("SMTP_FROM_EMAIL") ?? optionalEnv("SMTP_USER"),
    fromName: optionalEnv("SMTP_FROM_NAME") ?? "OS.learn",
  },
  corsOrigins: (() => {
    const origins = (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((o) => o.trim().replace(/\/+$/, ""))
      .filter(Boolean);
    if (origins.length > 0) return origins;
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "CORS_ORIGINS is not set in production; defaulting to production origin only.",
      );
      return ["https://operatingsystemlearn.vercel.app"];
    }
    return [
      "https://operatingsystemlearn.vercel.app",
      "http://localhost:3000",
    ];
  })(),
};
