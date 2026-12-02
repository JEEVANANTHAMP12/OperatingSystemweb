import "server-only";

import type { User } from "@supabase/supabase-js";
import { cache } from "react";

import { getMyProfile } from "@/lib/api-service";
import { createClient } from "@/lib/supabase/server";

export type AuthContext = {
  user: User | null;
  accessToken: string | null;
};

export type ProfileSummary = {
  fullName: string;
  avatarUrl: string | null;
};

/**
 * Resolves the current Supabase user and the access token used to call the
 * NestJS API. The Supabase session itself stays cookie-based in Next.js.
 */
export const getAuthContext = cache(async (): Promise<AuthContext> => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { user: null, accessToken: null };
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    return { user, accessToken: session?.access_token ?? null };
  } catch {
    return { user: null, accessToken: null };
  }
});

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const { user } = await getAuthContext();
  return user;
});

export const getProfile = cache(
  async (user: User): Promise<ProfileSummary> => {
    const { accessToken } = await getAuthContext();
    let profile: Awaited<ReturnType<typeof getMyProfile>> | null = null;

    if (accessToken) {
      try {
        profile = await getMyProfile(accessToken);
      } catch {
        profile = null;
      }
    }

    const metadataName =
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined);
    const metadataAvatar =
      (user.user_metadata?.avatar_url as string | undefined) ??
      (user.user_metadata?.picture as string | undefined);

    return {
      fullName:
        profile?.fullName ??
        metadataName ??
        user.email?.split("@")[0] ??
        "Learner",
      avatarUrl: profile?.avatarUrl ?? metadataAvatar ?? null,
    };
  },
);

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
