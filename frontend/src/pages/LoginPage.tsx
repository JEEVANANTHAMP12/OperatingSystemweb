import { useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/turnstile-widget";
import { BrandLogo } from "@/components/brand-logo";
import {
  getTurnstilePendingMessage,
  isTurnstileEnabled,
  type TurnstileStatus,
} from "@/lib/turnstile";
import { useAuth } from "@/lib/auth-context";
import type { AuthFormState } from "@/lib/auth-types";
import { safeRedirectPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { loginSchema } from "@/lib/validation";

const HERO_ILLUSTRATION_URL =
  "https://res.cloudinary.com/subframe/image/upload/v1797502516/uploads/56319/spzxnqfu990z8j0ojumx.png";

function BrandMark() {
  return (
    <Link
      to="/"
      aria-label="OSLearn Home"
      className="inline-flex w-fit items-center rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1cb0f6]"
    >
      <BrandLogo size="md" tone="light" />
    </Link>
  );
}

function InlineError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-1.5 font-['Nunito'] text-[13px] font-bold leading-[18px] text-[#b42318]"
    >
      <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

function ErrorBanner({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[16px] border-2 border-[#fecdca] bg-[#fef3f2] px-4 py-3 font-['Nunito'] text-[14px] font-bold leading-[20px] text-[#b42318]"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function LoginHeroPanel() {
  return (
    <aside className="hidden w-1/2 flex-none flex-col items-center justify-center gap-10 self-stretch bg-[#eefbe3] px-12 py-12 lg:flex xl:px-16">
      <div className="flex w-full max-w-[520px] flex-col items-start gap-3">
        <span className="font-['Nunito'] text-[16px] font-extrabold leading-[22px] text-[#2b6b00]">
          Welcome back, reader
        </span>
        <h2 className="w-full font-['Nunito'] text-[40px] font-extrabold leading-[46px] tracking-[-0.02em] text-[#1f2430] xl:text-[44px] xl:leading-[50px]">
          The CPU saved your spot in line
        </h2>
        <p className="w-full font-['Nunito'] text-[17px] font-medium leading-[27px] text-[#4b5263] xl:text-[18px] xl:leading-[28px]">
          Pick up right where you stopped reading. Your highlights, notes and
          streak are all here waiting for you.
        </p>
      </div>

      <div className="relative flex w-full max-w-[520px] flex-col items-center gap-4 rounded-[28px] border-2 border-b-[6px] border-solid border-[#cdeeb0] bg-white px-6 pb-6 pt-10">
        <img
          className="h-[210px] w-full flex-none object-contain"
          src={HERO_ILLUSTRATION_URL}
          alt="Friendly colorful process characters queuing up at a CPU counter"
        />

        <div className="flex w-full flex-col items-start gap-2 rounded-[16px] bg-[#f6f7f9] px-4 py-3">
          <div className="flex w-full items-center justify-between gap-3">
            <span className="min-w-0 truncate font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]">
              3.2 CPU Scheduling
            </span>
            <span className="shrink-0 whitespace-nowrap font-['Nunito'] text-[14px] font-bold leading-[20px] text-[#4b5263] tabular-nums">
              60% read
            </span>
          </div>
          <div className="flex h-3 w-full flex-none items-start overflow-hidden rounded-full bg-[#e5e7eb]">
            <div className="h-3 w-[60%] flex-none rounded-full bg-[#58cc02]" />
          </div>
        </div>

        <div className="absolute -left-[18px] -top-[18px] flex rotate-[-6deg] cursor-default items-center gap-1.5 rounded-[16px] border-2 border-b-4 border-solid border-[#f5d98b] bg-[#fff4d6] px-4 py-2 transition-all duration-300 hover:rotate-0 hover:scale-105">
          <span className="font-['Nunito'] text-[16px] font-extrabold leading-[20px] text-[#8a5a00]">
            🔥 4-day streak
          </span>
        </div>

        <div className="absolute -right-[14px] top-[24px] flex rotate-[5deg] cursor-default items-center gap-1.5 rounded-[16px] border-2 border-b-4 border-solid border-[#c9b3ff] bg-[#f1eaff] px-4 py-2 transition-all duration-300 hover:rotate-0 hover:scale-105">
          <span className="font-['Nunito'] text-[16px] font-extrabold leading-[20px] text-[#5b2bb5]">
            +120 XP this week
          </span>
        </div>
      </div>
    </aside>
  );
}

export function LoginPage() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const callbackUrl = searchParams.get("callbackUrl") ?? undefined;
  const initialError = searchParams.get("error") ?? undefined;
  const destination = safeRedirectPath(callbackUrl);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [state, setState] = useState<AuthFormState>({ error: initialError });
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] =
    useState<TurnstileStatus>("loading");
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);

  if (!loading && user) {
    const defaultTarget = isAdmin ? "/admin" : "/dashboard";
    const target = isPasswordRecovery
      ? "/reset-password"
      : callbackUrl
        ? safeRedirectPath(callbackUrl, defaultTarget)
        : defaultTarget;
    return <Navigate to={target} replace />;
  }

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get("email") ?? email).trim();
    const submittedPassword = String(formData.get("password") ?? password);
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

      const userIsAdmin =
        data.user?.app_metadata?.role === "admin" ||
        (Array.isArray(data.user?.app_metadata?.roles) &&
          data.user.app_metadata.roles.includes("admin"));

      navigate(
        callbackUrl ? destination : userIsAdmin ? "/admin" : destination,
        { replace: true },
      );
    } catch (error) {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Unable to log in. Please check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }

  const registerSearch = searchParams.toString();
  const registerHref = registerSearch
    ? `/register?${registerSearch}`
    : "/register";

  return (
    <div className="flex min-h-dvh w-full items-stretch bg-white font-['Nunito'] text-[#1f2430] max-lg:flex-col">
      <LoginHeroPanel />

      <main className="flex grow flex-col items-center justify-center self-stretch bg-white px-5 py-8 sm:px-10 lg:px-16 lg:py-10">
        <div className="flex w-full max-w-[400px] flex-col items-stretch gap-5">
          <BrandMark />

          <div className="flex w-full flex-col items-start gap-1.5 pt-2">
            <h1 className="font-['Nunito'] text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] text-[#1f2430] sm:text-[34px] sm:leading-[40px]">
              Welcome back!
            </h1>
            <p className="font-['Nunito'] text-[16px] font-medium leading-[23px] text-[#4b5263] sm:text-[17px] sm:leading-[24px]">
              Log in to keep reading.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {/* Email */}
            <div className="flex w-full flex-col items-start gap-2">
              <label
                htmlFor="login-email"
                className="font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]"
              >
                Email
              </label>
              <div
                className={cn(
                  "flex h-14 w-full items-center gap-3 rounded-[16px] border-2 border-solid bg-[#f6f7f9] px-4 transition-all duration-200 hover:border-[#d1d5db] focus-within:border-[#1cb0f6] focus-within:bg-white",
                  emailError ? "border-[#ff4b4b] bg-white" : "border-[#e5e7eb]",
                )}
              >
                <Mail className="size-5 shrink-0 text-[#6b7280]" aria-hidden="true" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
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
                  disabled={pending}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "login-email-error" : undefined}
                  className="min-w-0 grow bg-transparent font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#1f2430] outline-none placeholder:text-neutral-400"
                />
              </div>
              <InlineError id="login-email-error" message={emailError} />
            </div>

            {/* Password */}
            <div className="flex w-full flex-col items-start gap-2">
              <div className="flex w-full items-center justify-between gap-3">
                <label
                  htmlFor="login-password"
                  className="font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  state={email ? { email } : undefined}
                  className="font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#0e7ac0] hover:underline"
                >
                  Forgot it?
                </Link>
              </div>
              <div
                className={cn(
                  "flex h-14 w-full items-center gap-3 rounded-[16px] border-2 border-solid bg-[#f6f7f9] px-4 transition-all duration-200 hover:border-[#d1d5db] focus-within:border-[#1cb0f6] focus-within:bg-white",
                  passwordError ? "border-[#ff4b4b] bg-white" : "border-[#e5e7eb]",
                )}
              >
                <Lock className="size-5 shrink-0 text-[#6b7280]" aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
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
                  disabled={pending}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? "login-password-error" : undefined
                  }
                  className="min-w-0 grow bg-transparent font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#1f2430] outline-none placeholder:text-neutral-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex shrink-0 cursor-pointer items-center justify-center rounded-[8px] p-1 text-[#6b7280] transition-colors hover:text-[#1f2430] focus-visible:outline-2 focus-visible:outline-[#1cb0f6]"
                >
                  {showPassword ? (
                    <EyeOff className="size-5" aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              <InlineError id="login-password-error" message={passwordError} />
            </div>

            {/* Keep me logged in */}
            <label className="flex w-full cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 flex-none items-center justify-center rounded-[8px] border-2 border-solid transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1cb0f6]",
                  rememberMe
                    ? "border-b-4 border-[#46a302] bg-[#58cc02] text-[#173a00]"
                    : "border-b-4 border-[#d1d5db] bg-white hover:border-[#58cc02]",
                )}
              >
                {rememberMe ? <Check className="size-3.5 stroke-[3.2]" /> : null}
              </span>
              <span className="font-['Nunito'] text-[15px] font-semibold leading-[20px] text-[#4b5263]">
                Keep me logged in on this device
              </span>
            </label>

            <TurnstileWidget
              ref={turnstileRef}
              action="login"
              theme="light"
              onToken={(token) => {
                setCaptchaToken(token);
                if (token && state.error) {
                  setState((prev) => ({ ...prev, error: undefined }));
                }
              }}
              onStatusChange={setCaptchaStatus}
            />

            <ErrorBanner message={state.error} />

            {/* Submit button */}
            <button
              type="submit"
              disabled={pending}
              className="flex h-14 w-full flex-none cursor-pointer items-center justify-center gap-2 rounded-[16px] border-b-4 border-solid border-[#46a302] bg-[#58cc02] font-['Nunito'] text-[18px] font-extrabold leading-[24px] text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {pending ? (
                <>
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  Logging in...
                </>
              ) : (
                "Log in"
              )}
            </button>
          </form>

          <div className="flex w-full flex-wrap items-center justify-center gap-1.5 pt-1">
            <span className="font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#4b5263]">
              New to OSLearn?
            </span>
            <Link
              to={registerHref}
              replace
              className="font-['Nunito'] text-[16px] font-extrabold leading-[22px] text-[#0e7ac0] hover:underline"
            >
              Create an account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
