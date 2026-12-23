import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

export type SupabaseConfig = {
  supabaseUrl?: string | null;
  supabaseAnonKey?: string | null;
  supabaseServiceRoleKey?: string | null;
};

export class ServiceRoleConfigurationError extends Error {
  constructor() {
    super("Server-side Supabase writes require SUPABASE_SERVICE_ROLE_KEY.");
    this.name = "ServiceRoleConfigurationError";
  }
}

export class SupabaseService {
  private readonly publicClient: SupabaseClient | null;
  private readonly adminClient: SupabaseClient | null;
  private readonly url: string | null;
  private readonly anonKey: string | null;

  constructor(overrides: SupabaseConfig = {}) {
    const url =
      overrides.supabaseUrl !== undefined
        ? overrides.supabaseUrl
        : config.supabaseUrl;
    const anonKey =
      overrides.supabaseAnonKey !== undefined
        ? overrides.supabaseAnonKey
        : config.supabaseAnonKey;
    const serviceRoleKey =
      overrides.supabaseServiceRoleKey !== undefined
        ? overrides.supabaseServiceRoleKey
        : config.supabaseServiceRoleKey;

    this.url = url;
    this.anonKey = anonKey;

    this.publicClient =
      url && anonKey ? createClient(url, anonKey, CLIENT_OPTIONS) : null;
    this.adminClient =
      url && serviceRoleKey
        ? createClient(url, serviceRoleKey, CLIENT_OPTIONS)
        : null;

    if (!this.publicClient && overrides.supabaseUrl === undefined) {
      console.warn(
        "Supabase public data access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }
    if (!this.adminClient && overrides.supabaseServiceRoleKey === undefined) {
      console.warn(
        "Supabase admin access is not configured. Set SUPABASE_SERVICE_ROLE_KEY for server-side writes.",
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
      throw new ServiceRoleConfigurationError();
    }
    return this.adminClient;
  }

  getUserClient(accessToken: string): SupabaseClient {
    if (!this.publicClient || !this.url || !this.anonKey) {
      throw new Error(
        "Supabase public access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    return createClient(this.url, this.anonKey, {
      ...CLIENT_OPTIONS,
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });
  }
}
