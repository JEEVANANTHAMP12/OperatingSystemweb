import dotenv from "dotenv";
import os from "node:os";

dotenv.config();

function requiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function positiveInt(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

export const config = {
  port: positiveInt("PORT", 3001),
  webConcurrency: positiveInt(
    "WEB_CONCURRENCY",
    Math.min(4, Math.max(1, os.cpus().length)),
  ),
  rateLimit: {
    enabled: (process.env.RATE_LIMIT_ENABLED ?? "true").toLowerCase() !== "false",
    windowMs: positiveInt("RATE_LIMIT_WINDOW_MS", 60_000),
    globalMax: positiveInt("RATE_LIMIT_GLOBAL", 300),
    authMax: positiveInt("RATE_LIMIT_AUTH", 30),
    writeMax: positiveInt("RATE_LIMIT_WRITE", 60),
    healthMax: positiveInt("RATE_LIMIT_HEALTH", 120),
  },
  supabaseUrl: requiredEnv("SUPABASE_URL"),
  supabaseAnonKey: requiredEnv("SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? null,
  supabaseJwtSecret: process.env.SUPABASE_JWT_SECRET ?? null,
  corsOrigins: (() => {
    const origins = (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((o) => o.trim().replace(/\/+$/, ""))
      .filter(Boolean);
    return origins.length > 0
      ? origins
      : [
          "https://operatingsystemcource.vercel.app",
          "http://localhost:3000",
        ];
  })(),
};
