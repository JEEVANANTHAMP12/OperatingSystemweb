import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { getSupabaseConfig, hasSupabaseConfig } from "./env";

let cachedClient: SupabaseClient<Database> | null = null;

export function createClient(): SupabaseClient<Database> | null {
  if (!hasSupabaseConfig()) return null;
  if (cachedClient) return cachedClient;

  const { url, anonKey } = getSupabaseConfig();
  cachedClient = createSupabaseClient<Database>(url, anonKey);
  return cachedClient;
}
