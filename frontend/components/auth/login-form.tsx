import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail } from "lucide-react";

import { AuthErrorMessage } from "@/components/auth/auth-feedback";
import { PasswordInput } from "@/components/auth/password-input";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/turnstile-widget";
import {
  getTurnstilePendingMessage,
  isTurnstileEnabled,
  type TurnstileStatus,
} from "@/lib/turnstile";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AuthFormState } from "@/lib/auth-types";
import { safeRedirectPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation";

export function LoginForm({
  callbackUrl,
  initialError,
  email: controlledEmail,
  onEmailChange,
}: {
  callbackUrl?: string;
  initialError?: string;
  email?: string;
  onEmailChange?: (email: string) => void;
}) {
  const navigate = useNavigate();
  const [internalEmail, setInternalEmail] = useState(controlledEmail ?? "");
  const [state, setState] = useState<AuthFormState>({ error: initialError });
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] =
    useState<TurnstileStatus>("loading");
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);

  const emailValue = controlledEmail ?? internalEmail;
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const destination = safeRedirectPath(callbackUrl);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get("email") ?? emailValue).trim();
    const submittedPassword = String(formData.get("password") ?? "");
    const parsed = loginSchema.safeParse({
      email: submittedEmail,
      password: submittedPassword,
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

    if (isTurnstileEnabled && !captchaToken) {
      setState({ error: getTurnstilePendingMessage(captchaStatus) });
      return;
    }

    setPending(true);
    setState({});

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
        ...(captchaToken ? { options: { captchaToken } } : {}),
      });

      if (error) {
        turnstileRef.current?.reset();
        setCaptchaToken(null);
        setState({ error: error.message });
        return;
      }

      const isAdmin =
        data.user?.app_metadata?.role === "admin" ||
        (Array.isArray(data.user?.app_metadata?.roles) &&
          data.user.app_metadata.roles.includes("admin"));

      navigate(callbackUrl ? destination : isAdmin ? "/admin" : destination, {
        replace: true,
      });
    } catch (error) {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to sign in. Please check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex h-full grow flex-col justify-between gap-4"
    >
      <FieldGroup className="gap-3.5">
        <Field>
          <FieldLabel
            htmlFor="login-email"
            className="text-xs font-medium text-foreground/90"
          >
            Email address
          </FieldLabel>
          <div className="group relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary"
            />
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={emailValue}
              onChange={(event) => {
                setInternalEmail(event.target.value);
                onEmailChange?.(event.target.value);
                if (state.fieldErrors?.email || state.error) {
                  setState((prev) => ({
                    ...prev,
                    error: undefined,
                    fieldErrors: prev.fieldErrors
                      ? { ...prev.fieldErrors, email: undefined }
                      : undefined,
                  }));
                }
              }}
              className="h-10 rounded-xl pl-10 transition-all duration-200"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "login-email-error" : undefined}
              disabled={pending}
            />
          </div>
          {emailError ? (
            <p
              id="login-email-error"
              className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              {emailError}
            </p>
          ) : null}
        </Field>

        <Field>
          <div className="flex items-center justify-between gap-3">
            <FieldLabel
              htmlFor="login-password"
              className="text-xs font-medium text-foreground/90"
            >
              Password
            </FieldLabel>
            <Link
              to="/forgot-password"
              state={emailValue ? { email: emailValue } : undefined}
              className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            leadingIcon={<Lock className="size-4" />}
            className="h-10"
            required
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "login-password-error" : undefined}
            disabled={pending}
            onChange={() => {
              if (state.fieldErrors?.password || state.error) {
                setState((prev) => ({
                  ...prev,
                  error: undefined,
                  fieldErrors: prev.fieldErrors
                    ? { ...prev.fieldErrors, password: undefined }
                    : undefined,
                }));
              }
            }}
          />
          {passwordError ? (
            <p
              id="login-password-error"
              className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              {passwordError}
            </p>
          ) : null}
        </Field>

        <TurnstileWidget
          ref={turnstileRef}
          action="login"
          theme="auto"
          onToken={setCaptchaToken}
          onStatusChange={setCaptchaStatus}
        />

        <AuthErrorMessage message={state.error} />
      </FieldGroup>

      <div className="space-y-3">
        <p className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          Your lesson progress, streaks, and certificates stay synced across devices.
        </p>

        <Button
          type="submit"
          className="h-10 w-full rounded-xl text-sm font-medium shadow-sm shadow-primary/20 transition-all duration-200"
          disabled={pending}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
