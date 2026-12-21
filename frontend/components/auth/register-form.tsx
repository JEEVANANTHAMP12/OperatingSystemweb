import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  User,
} from "lucide-react";

import {
  AuthErrorMessage,
  AuthStatusMessage,
  PasswordRequirementsList,
} from "@/components/auth/auth-feedback";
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
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AuthFormState } from "@/lib/auth-types";
import { triggerWelcomeEmail } from "@/lib/api-service";
import {
  BREACHED_PASSWORD_MESSAGE,
  checkPwnedPassword,
} from "@/lib/pwned-password";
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
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] =
    useState<TurnstileStatus>("loading");
  const signupTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const resendTurnstileRef = useRef<TurnstileWidgetHandle>(null);

  const email = controlledEmail ?? internalEmail;
  const setEmail = (next: string) => {
    setInternalEmail(next);
    onEmailChange?.(next);
  };

  const nameError = state.fieldErrors?.name?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  function changeStep(nextStep: RegistrationStep) {
    setCaptchaToken(null);
    setCaptchaStatus("loading");
    setStep(nextStep);
    onStepChange(nextStep);
  }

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

    if (isTurnstileEnabled && !captchaToken) {
      setState({ error: getTurnstilePendingMessage(captchaStatus) });
      return;
    }

    setPending(true);
    setState({});

    try {
      const pwned = await checkPwnedPassword(parsed.data.password);
      if (pwned.breached) {
        setState({
          fieldErrors: { password: [BREACHED_PASSWORD_MESSAGE] },
        });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.name },
          ...(captchaToken ? { captchaToken } : {}),
        },
      });

      if (error) {
        signupTurnstileRef.current?.reset();
        setCaptchaToken(null);
        setState({ error: error.message });
        return;
      }

      if (data.session) {
        void triggerWelcomeEmail(data.session.access_token).catch(() => {});
        navigate("/dashboard", { replace: true });
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        signupTurnstileRef.current?.reset();
        setCaptchaToken(null);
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
        message: `We sent a verification code to ${parsed.data.email}.`,
      });
    } catch (error) {
      signupTurnstileRef.current?.reset();
      setCaptchaToken(null);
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

    if (!/^\d{6,8}$/.test(code)) {
      setState({ error: "Enter the verification code from your email." });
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

      void triggerWelcomeEmail(data.session.access_token).catch(() => {});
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

    if (isTurnstileEnabled && !captchaToken) {
      setState({ error: getTurnstilePendingMessage(captchaStatus) });
      return;
    }

    setPending(true);
    setState({});

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        ...(captchaToken ? { options: { captchaToken } } : {}),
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
      resendTurnstileRef.current?.reset();
      setCaptchaToken(null);
      setPending(false);
    }
  }

  if (step === "verified") {
    return (
      <div className="animate-os-fade-up space-y-5">
        <AuthStatusMessage message={state.message} />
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
                Enter the verification code we sent to{" "}
                <span className="font-medium text-foreground">{email}</span>.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <FieldLabel htmlFor="verification-code" className="text-xs font-medium">
              Email verification code
            </FieldLabel>
            <Input
              id="verification-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,8}"
              maxLength={8}
              placeholder="00000000"
              required
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 8))
              }
              className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.25em] transition-all duration-200"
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

          <AuthErrorMessage message={state.error} />
          <AuthStatusMessage message={state.message} />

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

        <div className="flex flex-col items-center gap-2 text-sm">
          <TurnstileWidget
            key="legacy-resend"
            ref={resendTurnstileRef}
            action="resend_signup"
            theme="auto"
            onToken={setCaptchaToken}
            onStatusChange={setCaptchaStatus}
          />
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
      <FieldGroup className="gap-3.5">
        <Field>
          <FieldLabel
            htmlFor="register-name"
            className="text-xs font-medium text-foreground/90"
          >
            Full name
          </FieldLabel>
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
        </Field>

        <Field>
          <FieldLabel
            htmlFor="register-email"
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
        </Field>

        <Field>
          <FieldLabel
            htmlFor="register-password"
            className="text-xs font-medium text-foreground/90"
          >
            Password
          </FieldLabel>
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
          <PasswordRequirementsList
            id="register-password-rules"
            password={password}
          />
        </Field>
      </FieldGroup>

      <TurnstileWidget
        key="legacy-signup"
        ref={signupTurnstileRef}
        action="signup"
        theme="auto"
        onToken={setCaptchaToken}
        onStatusChange={setCaptchaStatus}
      />

      <AuthErrorMessage message={state.error} />
      <AuthStatusMessage message={state.message} />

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
