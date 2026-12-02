import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "./database.types";
import { getSupabaseConfig } from "./env";

/**
 * Supabase client for Server Components, Server Actions, and Route Handlers.
 * Reads/writes the auth session through Next.js cookies.
 */
export async function createClient() {
  const { url, anonKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            const sessionOptions = value
              ? { ...options, maxAge: undefined, expires: undefined }
              : options;
            cookieStore.set(name, value, sessionOptions);
          });
        } catch {
          // Server Components cannot set cookies. Middleware refreshes the
          // session, so this is safe to ignore here.
        }
      },
    },
  });
}
