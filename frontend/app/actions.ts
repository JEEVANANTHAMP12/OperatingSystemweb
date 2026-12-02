"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function signOutAction() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Signing out should always leave the user on the landing page, even if
    // Supabase is misconfigured or temporarily unreachable.
  }

  redirect("/");
}
