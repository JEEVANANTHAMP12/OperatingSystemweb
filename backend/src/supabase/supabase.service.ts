import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly url: string | null;
  private readonly anonKey: string | null;
  private readonly serviceRoleKey: string | null;
  private readonly publicClient: SupabaseClient | null;
  private readonly adminClient: SupabaseClient | null;

  constructor(config: ConfigService) {
    this.url = this.trim(
      config.get<string>("SUPABASE_URL") ??
        config.get<string>("NEXT_PUBLIC_SUPABASE_URL"),
    );
    this.anonKey = this.trim(
      config.get<string>("SUPABASE_ANON_KEY") ??
        config.get<string>("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    );
    this.serviceRoleKey = this.trim(
      config.get<string>("SUPABASE_SERVICE_ROLE_KEY"),
    );

    this.publicClient =
      this.url && this.anonKey
        ? createClient(this.url, this.anonKey, CLIENT_OPTIONS)
        : null;
    this.adminClient =
      this.url && this.serviceRoleKey
        ? createClient(this.url, this.serviceRoleKey, CLIENT_OPTIONS)
        : null;

    if (!this.publicClient) {
      this.logger.warn(
        "Supabase public data access is not configured. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_ANON_KEY.",
      );
    }
    if (!this.adminClient) {
      this.logger.warn(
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
      throw new ServiceUnavailableException(
        "Supabase public access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }

    return this.publicClient;
  }

  getAdminClient(): SupabaseClient {
    if (!this.adminClient) {
      throw new ServiceUnavailableException(
        "Supabase admin access is not configured. Set SUPABASE_SERVICE_ROLE_KEY.",
      );
    }

    return this.adminClient;
  }

  /**
   * Creates a request-scoped client that carries the user's Supabase access
   * token. Reads and writes through this client are enforced by RLS.
   */
  getUserClient(accessToken: string): SupabaseClient {
    if (!this.publicClient || !this.url || !this.anonKey) {
      throw new ServiceUnavailableException(
        "Supabase public access is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      );
    }

    if (!accessToken) {
      throw new ServiceUnavailableException("A Supabase access token is required.");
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

  private trim(value: string | undefined | null): string | null {
    return value?.trim() || null;
  }
}
