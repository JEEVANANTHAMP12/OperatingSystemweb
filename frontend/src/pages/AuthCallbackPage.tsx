import { useEffect } from "react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { Cpu, Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { createClient } from "@/lib/supabase/client";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function safeNext(value: string | null): string {
  if (
    value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !value.includes("..") &&
    !/[^\x20-\x7E]/.test(value)
  ) {
    return value;
  }
  return "/dashboard";
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const rawType = searchParams.get("type") ?? hashParams.get("type");
    const next = safeNext(
      searchParams.get("next") ??
        (rawType === "recovery" ? "/reset-password" : null),
    );
    const providerError =
      searchParams.get("error_description") ??
      searchParams.get("error") ??
      hashParams.get("error_description") ??
      hashParams.get("error");

    if (providerError) {
      navigate(`/login?error=${encodeURIComponent(providerError)}`, {
        replace: true,
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      navigate("/login?error=Supabase+is+not+configured", { replace: true });
      return;
    }

    let active = true;

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error }) => {
          if (!active) return;
          if (!error) {
            navigate(next, { replace: true });
          } else {
            navigate(
              "/login?error=We+could+not+complete+sign-in.+Please+try+again.",
              { replace: true },
            );
          }
        })
        .catch(() => {
          if (!active) return;
          navigate(
            "/login?error=We+could+not+complete+sign-in.+Please+try+again.",
            { replace: true },
          );
        });
      return () => {
        active = false;
      };
    }

    if (tokenHash && rawType && EMAIL_OTP_TYPES.has(rawType as EmailOtpType)) {
      supabase.auth
        .verifyOtp({
          token_hash: tokenHash,
          type: rawType as EmailOtpType,
        })
        .then(({ error }) => {
          if (!active) return;
          if (!error) {
            navigate(next, { replace: true });
          } else {
            navigate(
              `/login?error=${encodeURIComponent(error.message)}`,
              { replace: true },
            );
          }
        })
        .catch(() => {
          if (!active) return;
          navigate(
            "/login?error=We+could+not+verify+that+link.+Please+request+a+new+one.",
            { replace: true },
          );
        });
      return () => {
        active = false;
      };
    }

    // Wait for Supabase client initialization to finish processing any
    // implicit-flow URL hash tokens before navigating away from /auth/callback.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          navigate(`/login?error=${encodeURIComponent(error.message)}`, {
            replace: true,
          });
          return;
        }
        if (!data.session && next === "/reset-password") {
          navigate(
            "/forgot-password",
            { replace: true },
          );
          return;
        }
        navigate(next, { replace: true });
      })
      .catch(() => {
        if (!active) return;
        navigate(next, { replace: true });
      });

    return () => {
      active = false;
    };
  }, [navigate, searchParams]);

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-20rem] size-[42rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute inset-0 bg-dots opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="animate-os-fade-up relative z-10 flex w-full max-w-sm flex-col items-center rounded-2xl border border-border/70 bg-card/95 px-6 py-8 text-center shadow-xl backdrop-blur-xl">
        <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
          <Cpu className="size-5" />
        </span>
        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          Completing sign-in...
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Verifying your session and redirecting you back to OS.learn.
        </p>
      </div>
    </div>
  );
}
