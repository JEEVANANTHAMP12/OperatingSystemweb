import { useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  User,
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
import {
  getTurnstilePendingMessage,
  isTurnstileEnabled,
  type TurnstileStatus,
} from "@/lib/turnstile";
import { triggerWelcomeEmail } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { AuthFormState } from "@/lib/auth-types";
import {
  BREACHED_PASSWORD_MESSAGE,
  checkPwnedPassword,
} from "@/lib/pwned-password";
import { safeRedirectPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { getPasswordRules, registerSchema } from "@/lib/validation";

type RegistrationStep = "details" | "verify" | "verified";

const HERO_ILLUSTRATION_URL =
  "https://res.cloudinary.com/subframe/image/upload/v1797502516/uploads/56319/spzxnqfu990z8j0ojumx.png";

function getPasswordStrength(password: string) {
  const rules = getPasswordRules(password);
  const score = rules.filter((rule) => rule.satisfied).length;

  if (score === 0) {
    return {
      score: 0,
      label: "Start typing",
      labelColor: "text-[#6b7280]",
      barColor: "bg-[#e5e7eb]",
      rules,
    };
  }
  if (score === 1) {
    return {
      score: 1,
      label: "Keep going",
      labelColor: "text-[#b42318]",
      barColor: "bg-[#ff4b4b]",
      rules,
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: "Getting there",
      labelColor: "text-[#8a5a00]",
      barColor: "bg-[#ffc800]",
      rules,
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "Looking good",
      labelColor: "text-[#2b6b00]",
      barColor: "bg-[#58cc02]",
      rules,
    };
  }

  return {
    score: 4,
    label: "Super strong!",
    labelColor: "text-[#2b6b00]",
    barColor: "bg-[#58cc02]",
    rules,
  };
}

function BrandMark() {
  return (
    <Link
      to="/"
      className="book-logo inline-flex w-fit items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1cb0f6]"
    >
      <svg
        className="book-logo-mark size-[30px] flex-none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="24" height="24" rx="7" ry="7" fill="#58cc02" />
        <path
          d="M5.5 7.2c2-.7 4.2-.4 6.5 1.1 2.3-1.5 4.5-1.8 6.5-1.1v9.6c-2-.7-4.2-.4-6.5 1.1-2.3-1.5-4.5-1.8-6.5-1.1z"
          fill="#ffffff"
        />
        <path
          d="M12 8.3v9.6"
          fill="none"
          stroke="#58cc02"
          strokeWidth="1.2"
          strokeLinecap="butt"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="font-['Nunito'] text-[22px] font-extrabold leading-[28px] text-[#1f2430]">
        OS.learn
      </span>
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

function StatusBanner({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-[16px] border-2 border-[#cdeeb0] bg-[#eefbe3] px-4 py-3 font-['Nunito'] text-[14px] font-bold leading-[20px] text-[#2b6b00]"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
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

function RegisterHeroPanel() {
  return (
    <aside className="hidden w-1/2 flex-none flex-col items-center justify-center gap-10 self-stretch bg-[#eefbe3] px-12 py-12 lg:flex xl:px-16">
      <div className="flex w-full max-w-[520px] flex-col items-start gap-3">
        <span className="font-['Nunito'] text-[16px] font-extrabold leading-[22px] text-[#2b6b00]">
          New here? Hi!
        </span>
        <h2 className="w-full font-['Nunito'] text-[40px] font-extrabold leading-[46px] tracking-[-0.02em] text-[#1f2430] xl:text-[44px] xl:leading-[50px]">
          There&apos;s always room for one more process
        </h2>
        <p className="w-full font-['Nunito'] text-[17px] font-medium leading-[27px] text-[#4b5263] xl:text-[18px] xl:leading-[28px]">
          Make an account and start reading in under a minute. We&apos;ll keep
          your place, your highlights and your streak as you go.
        </p>
      </div>

      <div className="relative flex w-full max-w-[520px] flex-col items-center gap-4 rounded-[28px] border-2 border-b-[6px] border-solid border-[#cdeeb0] bg-white px-6 pb-6 pt-10">
        <img
          className="h-[210px] w-full flex-none object-contain"
          src={HERO_ILLUSTRATION_URL}
          alt="Friendly colorful process characters queuing up at a CPU counter"
        />

        <div className="flex w-full items-center gap-3 rounded-[16px] bg-[#f6f7f9] px-4 py-3">
          <div className="flex size-10 flex-none items-center justify-center rounded-[12px] bg-[#1cb0f6]">
            <BookOpen className="size-5 text-[#0b2a3d]" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <span className="font-['Nunito'] text-[13px] font-extrabold leading-[18px] text-[#4b5263]">
              Up first
            </span>
            <span className="w-full truncate font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]">
              1.1 What happens when you press Enter
            </span>
          </div>
          <span className="shrink-0 whitespace-nowrap font-['Nunito'] text-[14px] font-bold leading-[20px] text-[#4b5263]">
            8 min
          </span>
        </div>

        <div className="absolute -left-[18px] -top-[18px] flex rotate-[-6deg] cursor-default items-center gap-1.5 rounded-[16px] border-2 border-b-4 border-solid border-[#f5d98b] bg-[#fff4d6] px-4 py-2 transition-all duration-300 hover:rotate-0 hover:scale-105">
          <span className="font-['Nunito'] text-[16px] font-extrabold leading-[20px] text-[#8a5a00]">
            📚 39 short lessons
          </span>
        </div>

        <div className="absolute -right-[14px] top-[24px] flex rotate-[5deg] cursor-default items-center gap-1.5 rounded-[16px] border-2 border-b-4 border-solid border-[#c9b3ff] bg-[#f1eaff] px-4 py-2 transition-all duration-300 hover:rotate-0 hover:scale-105">
          <span className="font-['Nunito'] text-[16px] font-extrabold leading-[20px] text-[#5b2bb5]">
            +10 XP every lesson
          </span>
        </div>
      </div>
    </aside>
  );
}

export function RegisterPage() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState<RegistrationStep>("details");
  const [state, setState] = useState<AuthFormState>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [termsError, setTermsError] = useState<string | undefined>();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] =
    useState<TurnstileStatus>("loading");
  const signupTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const resendTurnstileRef = useRef<TurnstileWidgetHandle>(null);

  if (!loading && user) {
    const defaultTarget = isAdmin ? "/admin" : "/dashboard";
    const callbackUrl = searchParams.get("callbackUrl");
    const target = isPasswordRecovery
      ? "/reset-password"
      : callbackUrl
        ? safeRedirectPath(callbackUrl, defaultTarget)
        : defaultTarget;
    return <Navigate to={target} replace />;
  }

  const nameError = state.fieldErrors?.name?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const strength = getPasswordStrength(password);
  const showStrengthCard = passwordFocused || password.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse({ name, email, password });

    if (!parsed.success) {
      setState({ fieldErrors: parsed.error.flatten().fieldErrors });
      if (!agreed) {
        setTermsError("Please agree to the Terms and Privacy Policy.");
      } else {
        setTermsError(undefined);
      }
      return;
    }

    if (!agreed) {
      setState({});
      setTermsError("Please agree to the Terms and Privacy Policy.");
      return;
    }

    setTermsError(undefined);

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

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        signupTurnstileRef.current?.reset();
        setCaptchaToken(null);
        setState({
          error:
            "An account with this email already exists. Try logging in instead.",
        });
        return;
      }

      setName(parsed.data.name);
      setEmail(parsed.data.email);
      setPassword("");
      setCode("");
      setCaptchaToken(null);
      setCaptchaStatus("loading");
      setStep("verify");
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
        setStep("verified");
        setState({
          message: "Your email is verified. Log in to start learning.",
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

  const loginSearch = searchParams.toString();
  const loginHref = loginSearch ? `/login?${loginSearch}` : "/login";

  return (
    <div className="flex min-h-dvh w-full items-stretch bg-white font-['Nunito'] text-[#1f2430] max-lg:flex-col">
      <RegisterHeroPanel />

      <main className="flex grow flex-col items-center justify-center self-stretch bg-white px-5 py-8 sm:px-10 lg:px-16 lg:py-10">
        <div className="flex w-full max-w-[400px] flex-col items-stretch gap-5">
          <BrandMark />

          {step === "details" ? (
            <>
              <div className="flex w-full flex-col items-start gap-1.5 pt-1">
                <h1 className="font-['Nunito'] text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] text-[#1f2430] sm:text-[34px] sm:leading-[40px]">
                  Create your account
                </h1>
                <p className="font-['Nunito'] text-[16px] font-medium leading-[23px] text-[#4b5263] sm:text-[17px] sm:leading-[24px]">
                  It takes less than a minute. Pinky promise.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                {/* Name */}
                <div className="flex w-full flex-col items-start gap-2">
                  <label
                    htmlFor="register-name"
                    className="font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]"
                  >
                    Your name
                  </label>
                  <div
                    className={cn(
                      "flex h-14 w-full items-center gap-3 rounded-[16px] border-2 border-solid bg-[#f6f7f9] px-4 transition-all duration-200 hover:border-[#d1d5db] focus-within:border-[#1cb0f6] focus-within:bg-white",
                      nameError ? "border-[#ff4b4b] bg-white" : "border-[#e5e7eb]",
                    )}
                  >
                    <User className="size-5 shrink-0 text-[#6b7280]" aria-hidden="true" />
                    <input
                      id="register-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="What should we call you?"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      disabled={pending}
                      aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? "register-name-error" : undefined}
                      className="min-w-0 grow bg-transparent font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#1f2430] outline-none placeholder:text-neutral-400"
                    />
                  </div>
                  <InlineError id="register-name-error" message={nameError} />
                </div>

                {/* Email */}
                <div className="flex w-full flex-col items-start gap-2">
                  <label
                    htmlFor="register-email"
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
                      id="register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      disabled={pending}
                      aria-invalid={Boolean(emailError)}
                      aria-describedby={emailError ? "register-email-error" : undefined}
                      className="min-w-0 grow bg-transparent font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#1f2430] outline-none placeholder:text-neutral-400"
                    />
                  </div>
                  <InlineError id="register-email-error" message={emailError} />
                </div>

                {/* Password */}
                <div className="flex w-full flex-col items-start gap-2">
                  <label
                    htmlFor="register-password"
                    className="font-['Nunito'] text-[15px] font-extrabold leading-[20px] text-[#1f2430]"
                  >
                    Password
                  </label>
                  <div
                    className={cn(
                      "flex h-14 w-full items-center gap-3 rounded-[16px] border-2 border-solid px-4 transition-all duration-200",
                      passwordError
                        ? "border-[#ff4b4b] bg-white"
                        : passwordFocused
                          ? "border-[#1cb0f6] bg-white"
                          : "border-[#e5e7eb] bg-[#f6f7f9] hover:border-[#d1d5db]",
                    )}
                  >
                    <Lock className="size-5 shrink-0 text-[#6b7280]" aria-hidden="true" />
                    <input
                      id="register-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      minLength={8}
                      maxLength={72}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      disabled={pending}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={
                        passwordError
                          ? "register-password-error"
                          : "register-password-rules"
                      }
                      className="min-w-0 grow bg-transparent font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#1f2430] outline-none placeholder:text-neutral-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-1 text-[#6b7280] transition-colors hover:text-[#1f2430] focus-visible:outline-2 focus-visible:outline-[#1cb0f6]"
                    >
                      {showPassword ? (
                        <EyeOff className="size-5" aria-hidden="true" />
                      ) : (
                        <Eye className="size-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <InlineError id="register-password-error" message={passwordError} />

                  {showStrengthCard ? (
                    <div
                      id="register-password-rules"
                      aria-live="polite"
                      className="flex w-full flex-col items-start gap-3 rounded-[16px] bg-[#f6f7f9] px-4 py-3.5"
                    >
                      <div className="flex w-full items-center gap-3">
                        <div className="flex grow items-center gap-1.5">
                          {[0, 1, 2, 3].map((index) => (
                            <div
                              key={index}
                              className={cn(
                                "h-2 grow rounded-full transition-all duration-300",
                                index < strength.score
                                  ? strength.barColor
                                  : "bg-[#e5e7eb]",
                              )}
                            />
                          ))}
                        </div>
                        <span
                          className={cn(
                            "whitespace-nowrap font-['Nunito'] text-[14px] font-extrabold leading-[20px]",
                            strength.labelColor,
                          )}
                        >
                          {strength.label}
                        </span>
                      </div>

                      <ul
                        aria-label="Password requirements"
                        className="flex w-full flex-col items-start gap-1.5"
                      >
                        {strength.rules.map((rule) => (
                          <li
                            key={rule.label}
                            className="flex items-center gap-2"
                          >
                            {rule.satisfied ? (
                              <span
                                aria-hidden="true"
                                className="flex size-5 flex-none items-center justify-center rounded-full bg-[#58cc02]"
                              >
                                <Check className="size-3 stroke-[3] text-[#173a00]" />
                              </span>
                            ) : (
                              <span
                                aria-hidden="true"
                                className="flex size-5 flex-none rounded-full border-2 border-solid border-[#d1d5db] bg-white"
                              />
                            )}
                            <span
                              className={cn(
                                "font-['Nunito'] text-[14px] leading-[20px] transition-colors",
                                rule.satisfied
                                  ? "font-bold text-[#1f2430]"
                                  : "font-semibold text-[#6b7280]",
                              )}
                            >
                              {rule.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                {/* Terms checkbox */}
                <div className="flex w-full flex-col gap-1.5">
                  <label className="flex w-full cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(event) => {
                        setAgreed(event.target.checked);
                        if (event.target.checked) setTermsError(undefined);
                      }}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-6 flex-none items-center justify-center rounded-[8px] border-2 border-b-4 border-solid transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1cb0f6]",
                        agreed
                          ? "border-[#46a302] bg-[#58cc02] text-[#173a00]"
                          : termsError
                            ? "border-[#ff4b4b] bg-white"
                            : "border-[#d1d5db] bg-white hover:border-[#58cc02]",
                      )}
                    >
                      {agreed ? <Check className="size-3.5 stroke-[3.2]" /> : null}
                    </span>
                    <span className="flex grow flex-wrap items-center gap-x-1 gap-y-0.5 font-['Nunito'] text-[15px] font-semibold leading-[22px] text-[#4b5263]">
                      <span>I agree to the</span>
                      <Link
                        to="/privacy"
                        className="font-extrabold text-[#0e7ac0] hover:underline"
                      >
                        Terms
                      </Link>
                      <span>and</span>
                      <Link
                        to="/privacy"
                        className="font-extrabold text-[#0e7ac0] hover:underline"
                      >
                        Privacy Policy
                      </Link>
                    </span>
                  </label>
                  <InlineError message={termsError} />
                </div>

                <TurnstileWidget
                  key="signup"
                  ref={signupTurnstileRef}
                  action="signup"
                  theme="light"
                  onToken={setCaptchaToken}
                  onStatusChange={setCaptchaStatus}
                />

                <ErrorBanner message={state.error} />
                <StatusBanner message={state.message} />

                {/* Primary submit button */}
                <button
                  type="submit"
                  disabled={pending}
                  className="flex h-14 w-full flex-none cursor-pointer items-center justify-center gap-2 rounded-[16px] border-b-4 border-solid border-[#46a302] bg-[#58cc02] font-['Nunito'] text-[18px] font-extrabold leading-[24px] text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {pending ? (
                    <>
                      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                      Creating account...
                    </>
                  ) : (
                    "Create account"
                  )}
                </button>
              </form>

              <div className="flex w-full flex-wrap items-center justify-center gap-1.5 pt-1">
                <span className="font-['Nunito'] text-[16px] font-semibold leading-[22px] text-[#4b5263]">
                  Already have an account?
                </span>
                <Link
                  to={loginHref}
                  replace
                  className="font-['Nunito'] text-[16px] font-extrabold leading-[22px] text-[#0e7ac0] hover:underline"
                >
                  Log in
                </Link>
              </div>
            </>
          ) : step === "verify" ? (
            <div className="flex flex-col gap-5 pt-1">
              <div className="flex flex-col items-start gap-1.5">
                <h1 className="font-['Nunito'] text-[28px] font-extrabold leading-[34px] text-[#1f2430] sm:text-[32px] sm:leading-[38px]">
                  Verify your email
                </h1>
                <p className="font-['Nunito'] text-[16px] font-medium leading-[23px] text-[#4b5263]">
                  Enter the verification code we sent to your inbox.
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-[16px] border-2 border-[#cdeeb0] bg-[#eefbe3] p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#58cc02] text-[#173a00]">
                  <MailCheck className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-['Nunito'] text-[15px] font-extrabold text-[#1f2430]">
                    Check your inbox
                  </p>
                  <p className="mt-0.5 break-all font-['Nunito'] text-[14px] font-semibold leading-[20px] text-[#4b5263]">
                    Code sent to{" "}
                    <span className="font-extrabold text-[#1f2430]">{email}</span>.
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerify} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="verification-code"
                    className="font-['Nunito'] text-[15px] font-extrabold text-[#1f2430]"
                  >
                    Verification code
                  </label>
                  <input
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
                    disabled={pending}
                    className="h-14 w-full rounded-[16px] border-2 border-solid border-[#e5e7eb] bg-[#f6f7f9] px-4 text-center font-mono text-[20px] font-bold tracking-[0.25em] text-[#1f2430] outline-none transition-all duration-200 focus:border-[#1cb0f6] focus:bg-white"
                  />
                </div>

                <ErrorBanner message={state.error} />
                <StatusBanner message={state.message} />

                <button
                  type="submit"
                  disabled={pending}
                  className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] border-b-4 border-solid border-[#46a302] bg-[#58cc02] font-['Nunito'] text-[18px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {pending ? (
                    <>
                      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                      Verifying...
                    </>
                  ) : (
                    "Verify email"
                  )}
                </button>
              </form>

              <div className="flex flex-col items-center gap-3 pt-1">
                <TurnstileWidget
                  key="resend"
                  ref={resendTurnstileRef}
                  action="resend_signup"
                  theme="light"
                  onToken={setCaptchaToken}
                  onStatusChange={setCaptchaStatus}
                />
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={pending}
                  className="cursor-pointer font-['Nunito'] text-[15px] font-extrabold text-[#0e7ac0] hover:underline disabled:opacity-60"
                >
                  Resend verification code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCaptchaToken(null);
                    setCaptchaStatus("loading");
                    setStep("details");
                    setCode("");
                    setState({});
                  }}
                  disabled={pending}
                  className="cursor-pointer font-['Nunito'] text-[14px] font-semibold text-[#6b7280] hover:text-[#1f2430] hover:underline"
                >
                  Use a different email
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 pt-1">
              <div className="flex flex-col items-start gap-1.5">
                <h1 className="font-['Nunito'] text-[28px] font-extrabold leading-[34px] text-[#1f2430] sm:text-[32px] sm:leading-[38px]">
                  Email verified!
                </h1>
                <p className="font-['Nunito'] text-[16px] font-medium leading-[23px] text-[#4b5263]">
                  Your account is ready for its first lesson.
                </p>
              </div>

              <StatusBanner message={state.message} />

              <Link
                to={loginHref}
                replace
                className="flex h-14 w-full items-center justify-center rounded-[16px] border-b-4 border-solid border-[#46a302] bg-[#58cc02] font-['Nunito'] text-[18px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2"
              >
                Continue to log in
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
