import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { PasswordInput } from "@/components/auth/password-input";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, registerSchema } from "@/lib/validation";

type ResetStep = "email" | "otp" | "password" | "success";

function getRecoveryError(message: string): string {
  if (/expired|invalid|otp|token/i.test(message)) {
    return "That code or link is invalid or expired. Request a new reset email and try again.";
  }
  return message;
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "PASSWORD_RECOVERY") {
        setError(null);
        setMessage(null);
        setStep("password");
      }
    });

    const authCode = searchParams.get("code");
    if (authCode) {
      supabase.auth
        .exchangeCodeForSession(authCode)
        .then(({ error: exchangeError }) => {
          if (!active) return;
          if (exchangeError) {
            setError(getRecoveryError(exchangeError.message));
            setStep("email");
            return;
          }
          setStep("password");
          navigate("/reset-password", { replace: true });
        })
        .catch((exchangeError: unknown) => {
          if (!active) return;
          setError(
            getRecoveryError(
              exchangeError instanceof Error
                ? exchangeError.message
                : "We could not verify this reset link. Request a new reset email.",
            ),
          );
        });
    } else if (window.location.hash.includes("type=recovery")) {
      void supabase.auth.getSession().then(({ data }) => {
        if (active && data.session) setStep("password");
      });
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate, searchParams]);

  async function sendResetEmail(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const parsed = loginSchema.shape.email.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.",
      );
      return;
    }

    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(
        parsed.data,
        { redirectTo: `${window.location.origin}/reset-password` },
      );
      if (requestError) {
        setError(requestError.message);
        return;
      }
      setEmail(parsed.data);
      setCode("");
      setStep("otp");
      setMessage(
        "If an account exists for this address, a password reset email is on its way.",
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to send a reset email. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your reset email.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.",
      );
      return;
    }

    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
      });
      if (verifyError) {
        setError(getRecoveryError(verifyError.message));
        return;
      }
      setStep("password");
    } catch (verifyError) {
      setError(
        getRecoveryError(
          verifyError instanceof Error
            ? verifyError.message
            : "Unable to verify that code. Please try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const passwordResult = registerSchema.shape.password.safeParse(password);
    if (!passwordResult.success) {
      setError(
        passwordResult.error.issues[0]?.message ??
          "Choose a password that meets the requirements.",
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.",
      );
      return;
    }

    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(getRecoveryError(updateError.message));
        return;
      }
      setStep("success");
      setMessage("Your password has been updated.");
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update your password. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  const stepContent = {
    email: {
      title: "Reset your password",
      description: "Enter the email address linked to your account.",
    },
    otp: {
      title: "Check your email",
      description: `Enter the 6-digit reset code sent to ${email}.`,
    },
    password: {
      title: "Choose a new password",
      description: "Create a strong password to secure your account.",
    },
    success: {
      title: "Password updated",
      description: "Your password has been changed successfully.",
    },
  }[step];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-48 left-1/2 size-[46rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute inset-0 bg-dots opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Cpu className="size-4" />
          </span>
          <span>
            OS<span className="text-muted-foreground">.learn</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md overflow-hidden rounded-2xl border-border/70 bg-card/95 shadow-xl backdrop-blur-xl">
          <CardHeader className="space-y-2 px-6 pt-7 sm:px-8">
            <Link
              to="/login"
              className="mb-1 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to sign in
            </Link>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {stepContent.title}
            </CardTitle>
            <CardDescription>{stepContent.description}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pb-7 sm:px-8">
            {message ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                <span>{message}</span>
              </div>
            ) : null}
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs leading-relaxed text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {step === "email" ? (
              <form onSubmit={sendResetEmail} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Email address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="h-11 rounded-xl pl-10"
                      required
                      disabled={pending}
                    />
                  </div>
                </div>
                <Button type="submit" className="h-11 w-full rounded-xl" disabled={pending}>
                  {pending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Sending reset email...
                    </>
                  ) : (
                    "Send reset code"
                  )}
                </Button>
              </form>
            ) : null}

            {step === "otp" ? (
              <div className="space-y-4">
                <form onSubmit={verifyCode} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reset-code">6-digit verification code</Label>
                    <Input
                      id="reset-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="000000"
                      value={code}
                      onChange={(event) =>
                        setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.4em]"
                      required
                      disabled={pending}
                    />
                    <p className="text-xs text-muted-foreground">
                      Codes expire. If yours has expired, request a new one.
                    </p>
                  </div>
                  <Button type="submit" className="h-11 w-full rounded-xl" disabled={pending}>
                    {pending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Verifying code...
                      </>
                    ) : (
                      "Verify code"
                    )}
                  </Button>
                </form>
                <div className="flex flex-col items-center gap-2 text-xs">
                  <button
                    type="button"
                    className="font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
                    onClick={() => void sendResetEmail()}
                    disabled={pending}
                  >
                    Resend reset code
                  </button>
                  <button
                    type="button"
                    className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                    onClick={() => {
                      setStep("email");
                      setCode("");
                      setError(null);
                      setMessage(null);
                    }}
                    disabled={pending}
                  >
                    Use a different email
                  </button>
                </div>
              </div>
            ) : null}

            {step === "password" ? (
              <form onSubmit={updatePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <PasswordInput
                    id="new-password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    disabled={pending}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <PasswordInput
                    id="confirm-password"
                    autoComplete="new-password"
                    placeholder="Enter your new password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    disabled={pending}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Use 8–72 characters with uppercase, lowercase, and a number.
                </p>
                <Button type="submit" className="h-11 w-full rounded-xl" disabled={pending}>
                  {pending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Updating password...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-4" />
                      Update password
                    </>
                  )}
                </Button>
              </form>
            ) : null}

            {step === "success" ? (
              <Link to="/dashboard" className="block">
                <Button className="h-11 w-full rounded-xl">
                  Continue to OS.learn
                </Button>
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
