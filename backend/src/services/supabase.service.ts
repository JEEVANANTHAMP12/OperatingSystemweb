import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

export class SupabaseService {
  private readonly publicClient: SupabaseClient | null;
  private readonly adminClient: SupabaseClient | null;

  constructor() {
    this.publicClient =
      config.supabaseUrl && config.supabaseAnonKey
        ? createClient(config.supabaseUrl, config.supabaseAnonKey, CLIENT_OPTIONS)
        : null;
    this.adminClient =
      config.supabaseUrl && config.supabaseServiceRoleKey
        ? createClient(config.supabaseUrl, config.supabaseServiceRoleKey, CLIENT_OPTIONS)
        : null;

    if (!this.publicClient) {
      console.warn(
        "Supabase public data access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }
    if (!this.adminClient) {
      console.warn(
        "Supabase admin access is not configured. Set SUPABASE_SERVICE_ROLE_KEY for curriculum mutations.",
      );
    }
  }

  get isPublicConfigured(): boolean {
    return Boolean(this.publicClient);
  }

  get isAdminConfigured(): boolean {
    return Boolean(this.adminClient);
  }

  getPublicClient(): SupabaseClient {
    if (!this.publicClient) {
      throw new Error(
        "Supabase public access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }
    return this.publicClient;
  }

  getAdminClient(): SupabaseClient {
    if (!this.adminClient) {
      throw new Error(
        "Supabase admin access is not configured. Set SUPABASE_SERVICE_ROLE_KEY.",
      );
    }
    return this.adminClient;
  }

  getUserClient(accessToken: string): SupabaseClient {
    if (!this.publicClient || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error(
        "Supabase public access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    return createClient(config.supabaseUrl, config.supabaseAnonKey, {
      ...CLIENT_OPTIONS,
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });
  }
}
