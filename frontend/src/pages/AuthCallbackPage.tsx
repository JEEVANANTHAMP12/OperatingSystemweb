import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { createClient } from "@/lib/supabase/client";

function safeNext(value: string | null): string {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.includes("..")) {
    return value;
  }
  return "/dashboard";
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const code = searchParams.get("code");
    const next = safeNext(searchParams.get("next"));
    const providerError =
      searchParams.get("error_description") ?? searchParams.get("error");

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

    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        if (!error) {
          navigate(next, { replace: true });
        } else {
          navigate(
            "/login?error=We+could+not+complete+sign-in.+Please+try+again.",
            { replace: true },
          );
        }
      });
      return;
    }

    navigate(next, { replace: true });
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Completing sign-in...
      </div>
    </div>
  );
}
