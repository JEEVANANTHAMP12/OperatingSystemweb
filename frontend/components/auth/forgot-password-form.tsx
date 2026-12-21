import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MailCheck,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import type { AuthFormState } from "@/lib/auth-types";
import {
  BREACHED_PASSWORD_MESSAGE,
  checkPwnedPassword,
} from "@/lib/pwned-password";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation";

export type PasswordResetStep = "request" | "verify" | "reset" | "done";

export function ForgotPasswordForm({
  onStepChange,
  initialStep = "request",
  initialEmail = "",
}: {
  onStepChange?: (step: PasswordResetStep) => void;
  initialStep?: PasswordResetStep;
  initialEmail?: string;
}) {
  const navigate = useNavigate();
  const { isPasswordRecovery, clearPasswordRecovery, signOut } = useAuth();

  const [step, setStep] = useState<PasswordResetStep>(
    isPasswordRecovery ? "reset" : initialStep,
  );
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, setState] = useState<AuthFormState>({});
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] =
    useState<TurnstileStatus>("loading");
  const requestTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const resendTurnstileRef = useRef<TurnstileWidgetHandle>(null);

  const onStepChangeRef = useRef(onStepChange);
  const prevInitialStepRef = useRef(initialStep);
  const prevInitialEmailRef = useRef(initialEmail);

  function changeStep(nextStep: PasswordResetStep) {
    setCaptchaToken(null);
    setCaptchaStatus("loading");
    setStep(nextStep);
  }

  useEffect(() => {
    onStepChangeRef.current = onStepChange;
  }, [onStepChange]);

  useEffect(() => {
    onStepChangeRef.current?.(step);
  }, [step]);

  useEffect(() => {
    if (prevInitialStepRef.current !== initialStep) {
      prevInitialStepRef.current = initialStep;
      if (initialStep === "reset" && step !== "reset" && step !== "done") {
        setStep("reset");
      }
    }
  }, [initialStep, step]);

  useEffect(() => {
    if (prevInitialEmailRef.current !== initialEmail) {
      prevInitialEmailRef.current = initialEmail;
      if (initialEmail) {
        setEmail(initialEmail);
      }
    }
  }, [initialEmail]);

  useEffect(() => {
    if (isPasswordRecovery && step !== "reset" && step !== "done") {
      setStep("reset");
      setState((prev) => ({
        message: prev.message ?? "Recovery verified. Choose a new password below.",
      }));
    }
  }, [isPasswordRecovery, step]);

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const confirmPasswordError = state.fieldErrors?.confirmPassword?.[0];

  async function sendRecoveryOtp(targetEmail: string, token: string | null) {
    const supabase = createClient();
    if (!supabase) {
      setState({
        error:
          "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.",
      });
      return false;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      targetEmail,
      token ? { captchaToken: token } : undefined,
    );

    if (error) {
      setState({ error: error.message });
      return false;
    }

    return true;
  }

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });

    if (!parsed.success) {
      setState({ fieldErrors: parsed.error.flatten().fieldErrors });
      return;
    }

    if (isTurnstileEnabled && !captchaToken) {
      setState({ error: getTurnstilePendingMessage(captchaStatus) });
      return;
    }

    setPending(true);
    setState({});

    try {
      const sent = await sendRecoveryOtp(parsed.data.email, captchaToken);
      if (!sent) {
        requestTurnstileRef.current?.reset();
        setCaptchaToken(null);
        return;
      }

      setEmail(parsed.data.email);
      setCode("");
      changeStep("verify");
      setState({
        message: `We sent a password reset code to ${parsed.data.email}.`,
      });
    } catch (error) {
      requestTurnstileRef.current?.reset();
      setCaptchaToken(null);
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to send the reset code. Please check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) {
      changeStep("request");
      setState({ error: "Enter your email address to receive a reset code." });
      return;
    }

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
        type: "recovery",
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      if (!data.session) {
        setState({
          error:
            "Unable to start a recovery session. Please request a new reset code.",
        });
        return;
      }

      setCode("");
      setPassword("");
      setConfirmPassword("");
      changeStep("reset");
      setState({ message: "Code verified. Choose your new password below." });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to verify the reset code. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      changeStep("request");
      setState({ error: "Enter your email address to receive a reset code." });
      return;
    }

    if (isTurnstileEnabled && !captchaToken) {
      setState({ error: getTurnstilePendingMessage(captchaStatus) });
      return;
    }

    setPending(true);
    setState({});

    try {
      const sent = await sendRecoveryOtp(email, captchaToken);
      if (!sent) return;

      setCode("");
      setState({ message: `A new reset code was sent to ${email}.` });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to resend the reset code. Please try again.",
      });
    } finally {
      resendTurnstileRef.current?.reset();
      setCaptchaToken(null);
      setPending(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });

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
      const pwned = await checkPwnedPassword(parsed.data.password);
      if (pwned.breached) {
        setState({
          fieldErrors: { password: [BREACHED_PASSWORD_MESSAGE] },
        });
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (error) {
        setState({ error: error.message });
        return;
      }

      clearPasswordRecovery();
      await signOut();
      setPassword("");
      setConfirmPassword("");
      changeStep("done");
      setState({
        message: "Your password has been updated. Sign in with your new password.",
      });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to update your password. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleCancelRecovery() {
    setPending(true);
    try {
      clearPasswordRecovery();
      await signOut();
    } finally {
      setPending(false);
      navigate("/login", { replace: true });
    }
  }

  if (step === "done") {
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

  if (step === "reset") {
    return (
      <form
        onSubmit={handleResetPassword}
        noValidate
        className="animate-os-fade-up space-y-4"
      >
        <div className="space-y-1.5">
          <Label
            htmlFor="reset-password"
            className="text-xs font-medium text-foreground/90"
          >
            New password
          </Label>
          <PasswordInput
            id="reset-password"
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
              passwordError ? "reset-password-error" : "reset-password-rules"
            }
            disabled={pending}
          />
          {passwordError ? (
            <p
              id="reset-password-error"
              className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              {passwordError}
            </p>
          ) : null}
          <PasswordRequirementsList
            id="reset-password-rules"
            password={password}
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="reset-confirm-password"
            className="text-xs font-medium text-foreground/90"
          >
            Confirm new password
          </Label>
          <PasswordInput
            id="reset-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            leadingIcon={<KeyRound className="size-4" />}
            className="h-10"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            aria-invalid={Boolean(confirmPasswordError)}
            aria-describedby={
              confirmPasswordError ? "reset-confirm-password-error" : undefined
            }
            disabled={pending}
          />
          {confirmPasswordError ? (
            <p
              id="reset-confirm-password-error"
              className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              {confirmPasswordError}
            </p>
          ) : null}
        </div>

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
              Updating password...
            </>
          ) : (
            <>
              Update password
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        <div className="text-center">
          <button
            type="button"
            className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            onClick={() => void handleCancelRecovery()}
            disabled={pending}
          >
            Cancel and return to sign in
          </button>
        </div>
      </form>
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
                Enter the reset code we sent to{" "}
                <span className="font-medium text-foreground">{email}</span>.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recovery-code" className="text-xs font-medium">
              Password reset code
            </Label>
            <Input
              id="recovery-code"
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
              aria-describedby="recovery-code-hint"
              disabled={pending}
            />
            <p
              id="recovery-code-hint"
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
              "Verify code"
            )}
          </Button>
        </form>

        <div className="flex flex-col items-center gap-2 text-sm">
          <TurnstileWidget
            key="verify-resend"
            ref={resendTurnstileRef}
            action="password_reset"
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
            Resend reset code
          </Button>
          <button
            type="button"
            className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            onClick={() => {
              changeStep("request");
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
    <form
      onSubmit={handleRequest}
      noValidate
      className="animate-os-fade-up space-y-4"
    >
      <div className="space-y-1.5">
        <Label
          htmlFor="forgot-email"
          className="text-xs font-medium text-foreground/90"
        >
          Email address
        </Label>
        <div className="group relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary"
          />
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 rounded-xl pl-10 transition-all duration-200"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
            disabled={pending}
          />
        </div>
        {emailError ? (
          <p
            id="forgot-email-error"
            className="animate-os-slide-down flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            {emailError}
          </p>
        ) : null}
      </div>

      <TurnstileWidget
        key="request-reset"
        ref={requestTurnstileRef}
        action="password_reset"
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
            Sending code...
          </>
        ) : (
          <>
            Send reset code
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  );
}
