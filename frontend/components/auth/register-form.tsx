import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthFormState } from "@/lib/auth-types";
import { createClient } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation";

function getSiteOrigin(): string {
  const configured =
    import.meta.env.VITE_SITE_URL || import.meta.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  return window.location.origin;
}

export function RegisterForm() {
  const navigate = useNavigate();
  const [state, setState] = useState<AuthFormState>({});
  const [pending, setPending] = useState(false);

  const nameError = state.fieldErrors?.name?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setState({ fieldErrors: parsed.error.flatten().fieldErrors });
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setState({
        error:
          "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.",
      });
      return;
    }

    setPending(true);
    setState({});

    const { name, email, password } = parsed.data;
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${getSiteOrigin()}/auth/callback?next=/dashboard`,
        },
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      if (!data.session) {
        setState({
          message:
            "Almost there — check your inbox to confirm your email, then sign in.",
        });
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to create your account. Please check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            required
            className="h-10"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "name-error" : undefined}
            disabled={pending}
          />
          {nameError ? (
            <p id="name-error" className="text-xs text-destructive">
              {nameError}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            className="h-10"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
            disabled={pending}
          />
          {emailError ? (
            <p id="email-error" className="text-xs text-destructive">
              {emailError}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
            minLength={8}
            maxLength={72}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={
              passwordError ? "password-error" : "password-hint"
            }
            disabled={pending}
          />
          {passwordError ? (
            <p id="password-error" className="text-xs text-destructive">
              {passwordError}
            </p>
          ) : (
            <p id="password-hint" className="text-xs text-muted-foreground">
              Use 8 characters or more.
            </p>
          )}
        </div>

        {state.error ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {state.error}
          </div>
        ) : null}

        {state.message ? (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <span className="flex items-start gap-2">
              <Check className="mt-0.5 size-3.5 shrink-0" />
              {state.message}
            </span>
          </div>
        ) : null}

        <Button type="submit" className="h-10 w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating account...
            </>
          ) : (
            "Create free account"
          )}
        </Button>
      </form>
    </div>
  );
}
