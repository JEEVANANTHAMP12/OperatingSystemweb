import dotenv from "dotenv";

dotenv.config();

function requiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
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
          "http://localhost:5173",
        ];
  })(),
};
