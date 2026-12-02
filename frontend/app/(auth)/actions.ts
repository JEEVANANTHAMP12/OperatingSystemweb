"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { AuthFormState } from "@/lib/auth-types";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema } from "@/lib/validation";

function safeCallbackUrl(value: FormDataEntryValue | null): string {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/dashboard";
}

async function getOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    "localhost:3000";
  const protocol =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

  return `${protocol}://${host}`;
}

function isSupabaseConfigError(error: unknown): error is Error {
  return (
    error instanceof Error &&
    error.message.startsWith("Supabase is not configured")
  );
}

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { name, email, password } = parsed.data;

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (isSupabaseConfigError(error)) {
      return { error: error.message };
    }
    throw error;
  }

  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.session) {
    return {
      message:
        "Almost there — check your inbox to confirm your email, then sign in.",
    };
  }

  redirect("/dashboard");
}

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (isSupabaseConfigError(error)) {
      return { error: error.message };
    }
    throw error;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.message === "Invalid login credentials") {
      return { error: "Invalid email or password. Please try again." };
    }
    return { error: error.message };
  }

  redirect(safeCallbackUrl(formData.get("callbackUrl")));
}

export async function googleSignInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (isSupabaseConfigError(error)) {
      return { error: error.message };
    }
    throw error;
  }

  const callbackUrl = safeCallbackUrl(formData.get("callbackUrl"));
  const origin = await getOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(callbackUrl)}`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.url) {
    return {
      error:
        "Could not start Google sign-in. Enable the Google provider in your Supabase project first.",
    };
  }

  redirect(data.url);
}
