"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { getSupabaseConfig } from "./env";

/**
 * Supabase client for Client Components.
 * Uses the public anon key and respects Row Level Security.
 */
export function createClient() {
  const { url, anonKey } = getSupabaseConfig();
  return createBrowserClient<Database>(url, anonKey);
}
