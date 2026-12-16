import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  User,
} from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthFormState } from "@/lib/auth-types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { registerSchema } from "@/lib/validation";

export type RegistrationStep = "details" | "verify" | "verified";

export function RegisterForm({
  onStepChange,
  email: controlledEmail,
  onEmailChange,
}: {
  onStepChange: (step: RegistrationStep) => void;
  email?: string;
  onEmailChange?: (email: string) => void;
}) {
  const navigate = useNavigate();
  const [state, setState] = useState<AuthFormState>({});
  const [step, setStep] = useState<RegistrationStep>("details");
  const [name, setName] = useState("");
  const [internalEmail, setInternalEmail] = useState(controlledEmail ?? "");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);

  const email = controlledEmail ?? internalEmail;
  const setEmail = (next: string) => {
    setInternalEmail(next);
    onEmailChange?.(next);
  };

  const nameError = state.fieldErrors?.name?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  function changeStep(nextStep: RegistrationStep) {
    setStep(nextStep);
    onStepChange(nextStep);
  }

  const passwordRules = [
    {
      label: "8 to 72 characters",
      satisfied: password.length >= 8 && password.length <= 72,
    },
    {
      label: "One uppercase letter",
      satisfied: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      satisfied: /[a-z]/.test(password),
    },
    {
      label: "One number",
      satisfied: /[0-9]/.test(password),
    },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse({ name, email, password });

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

    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.name } },
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      if (data.session) {
        navigate("/dashboard", { replace: true });
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setState({
          error:
            "An account with this email already exists. Try signing in instead.",
        });
        return;
      }

      setName(parsed.data.name);
      setEmail(parsed.data.email);
      setPassword("");
      setCode("");
      changeStep("verify");
      setState({
        message: `We sent a 6-digit verification code to ${parsed.data.email}.`,
      });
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

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!/^\d{6}$/.test(code)) {
      setState({ error: "Enter the 6-digit code from your email." });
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

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "signup",
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      if (!data.session) {
        changeStep("verified");
        setState({
          message: "Your email is verified. Sign in to start learning.",
        });
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to verify your email. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleResend() {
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

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      setCode("");
      setState({ message: `A new verification code was sent to ${email}.` });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to resend the code. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  if (step === "verified") {
    return (
      <div className="animate-os-fade-up space-y-5">
        <StatusMessage message={state.message} />
        <Link
          to="/login"
          className={cn(buttonVariants({ className: "h-11 w-full rounded-xl" }))}
        >
          Continue to sign in
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <div className="animate-os-fade-up space-y-5">
        <div className="rounded-xl border border-border/70 bg-muted/35 p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <MailCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">Check your inbox</p>
              <p className="mt-1 break-all text-xs leading-relaxed text-muted-foreground">
                Enter the 6-digit code we sent to{" "}
                <span className="font-medium text-foreground">{email}</span>.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="verification-code" className="text-xs font-medium">
              Email verification code
            </Label>
            <Input
              id="verification-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="000000"
              required
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.4em] transition-all duration-200"
              aria-describedby="verification-code-hint"
              disabled={pending}
            />
            <p
              id="verification-code-hint"
              className="text-xs text-muted-foreground"
            >
              The code is valid for a limited time.
            </p>
          </div>

          <ErrorMessage message={state.error} />
          <StatusMessage message={state.message} />

          <Button
            type="submit"
            className="h-11 w-full rounded-xl font-medium"
            disabled={pending}
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify email"
            )}
          </Button>
        </form>

        <div className="flex flex-col items-center gap-1.5 text-sm">
          <Button
            type="button"
            variant="ghost"
            className="h-9 rounded-lg text-xs"
            onClick={handleResend}
            disabled={pending}
          >
            Resend verification code
          </Button>
          <button
            type="button"
            className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            onClick={() => {
              changeStep("details");
              setCode("");
              setState({});
            }}
            disabled={pending}
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      <div className="space-y-1.5">
        <Label htmlFor="register-name" className="text-xs font-medium text-foreground/90">
          Full name
        </Label>
        <div className="group relative">
          <User
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary"
          />
          <Input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-10 rounded-xl pl-10 transition-all duration-200"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "register-name-error" : undefined}
            disabled={pending}
          />
        </div>
        {nameError ? (
          <p
            id="register-name-error"
            className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            {nameError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email" className="text-xs font-medium text-foreground/90">
          Email address
        </Label>
        <div className="group relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary"
          />
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 rounded-xl pl-10 transition-all duration-200"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "register-email-error" : undefined}
            disabled={pending}
          />
        </div>
        {emailError ? (
          <p
            id="register-email-error"
            className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-password" className="text-xs font-medium text-foreground/90">
          Password
        </Label>
        <PasswordInput
          id="register-password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          leadingIcon={<Lock className="size-4" />}
          className="h-10"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(passwordError)}
          aria-describedby={
            passwordError ? "register-password-error" : "register-password-rules"
          }
          disabled={pending}
        />
        {passwordError ? (
          <p
            id="register-password-error"
            className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            {passwordError}
          </p>
        ) : null}
        <ul
          id="register-password-rules"
          aria-label="Password requirements"
          className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1"
        >
          {passwordRules.map((rule) => (
            <li
              key={rule.label}
              aria-label={`${rule.label}: ${rule.satisfied ? "met" : "not met"}`}
              className={cn(
                "flex items-center gap-2 text-xs transition-colors duration-200 motion-reduce:transition-none",
                rule.satisfied
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-200 motion-reduce:transition-none",
                  rule.satisfied ? "bg-emerald-500/15" : "bg-muted",
                )}
                aria-hidden="true"
              >
                {rule.satisfied ? (
                  <Check className="size-3 animate-os-pop-in" />
                ) : (
                  <Circle className="size-2.5" />
                )}
              </span>
              {rule.label}
            </li>
          ))}
        </ul>
      </div>

      <ErrorMessage message={state.error} />
      <StatusMessage message={state.message} />

      <Button
        type="submit"
        className="h-10 w-full rounded-xl text-sm font-medium shadow-sm shadow-primary/20 transition-all duration-200"
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Creating account...
          </>
        ) : (
          <>
            Create free account
            <ArrowRight className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5" />
          </>
        )}
      </Button>
    </form>
  );
}

function ErrorMessage({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="animate-os-slide-down flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function StatusMessage({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="animate-os-slide-down flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
