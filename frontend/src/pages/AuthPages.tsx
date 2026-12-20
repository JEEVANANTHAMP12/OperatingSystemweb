import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Cpu,
  Loader2,
  Terminal,
} from "lucide-react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  ForgotPasswordForm,
  type PasswordResetStep,
} from "@/components/auth/forgot-password-form";
import { LoginForm } from "@/components/auth/login-form";
import {
  RegisterForm,
  type RegistrationStep,
} from "@/components/auth/register-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { DotPattern } from "@/components/magicui/dot-pattern";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { safeRedirectPath } from "@/lib/redirect";
import { cn } from "@/lib/utils";

const COURSE_HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: "10 modules",
  },
  {
    icon: Terminal,
    title: "39 lessons",
  },
  {
    icon: Award,
    title: "Hands-on labs",
  },
];

function AuthModeTabs({
  active,
  onSelect,
}: {
  active: "login" | "register";
  onSelect: (next: "login" | "register") => void;
}) {
  return (
      <nav
        aria-label="Authentication mode"
        className="relative grid grid-cols-2 rounded-full border border-border/80 bg-secondary p-1"
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-card shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
            active === "register" ? "translate-x-full" : "translate-x-0",
          )}
        />
      <button
        type="button"
        onClick={() => onSelect("login")}
        aria-current={active === "login" ? "page" : undefined}
        className={cn(
          "relative z-10 cursor-pointer rounded-lg py-2 text-center text-xs font-medium transition-colors duration-200",
          active === "login"
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        Sign in
      </button>
      <button
        type="button"
        onClick={() => onSelect("register")}
        aria-current={active === "register" ? "page" : undefined}
        className={cn(
          "relative z-10 cursor-pointer rounded-lg py-2 text-center text-xs font-medium transition-colors duration-200",
          active === "register"
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        Create account
      </button>
    </nav>
  );
}

const PASSWORD_RESET_ROUTES = [
  "/forgot-password",
  "/reset-password",
  "/update-password",
  "/auth/reset-password",
] as const;

function isPasswordResetPath(pathname: string): boolean {
  return PASSWORD_RESET_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function AuthBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <DotPattern
        spacing={26}
        className="opacity-55 [mask-image:radial-gradient(ellipse_at_center,white,transparent_78%)]"
      />
      <div className="absolute -top-48 left-1/2 size-[46rem] -translate-x-1/2 rounded-full bg-blue-300/25 blur-3xl dark:bg-blue-500/15" />
      <div className="absolute -bottom-56 right-0 size-[34rem] rounded-full bg-blue-200/25 blur-3xl dark:bg-blue-400/10" />
    </div>
  );
}

function AuthHeader() {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
      <Link
        to="/"
        className="group flex items-center gap-2.5 text-sm font-semibold tracking-tight"
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
          <Cpu className="size-4.5" />
        </span>
        <span className="font-heading text-[18px] font-medium tracking-[-0.02em]">
          OS.learn
        </span>
      </Link>

      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" />
          Back to home
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}

function AuthFooter() {
  return (
    <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-3.5 pt-2 text-xs text-muted-foreground sm:px-8">
      <span>Free forever. Built for curious minds.</span>
      <div className="flex items-center gap-4">
        <Link to="/privacy" className="underline-offset-4 hover:text-foreground hover:underline">
          Privacy
        </Link>
        <Link to="/cookies" className="underline-offset-4 hover:text-foreground hover:underline">
          Cookies
        </Link>
        <Link to="/" className="underline-offset-4 hover:underline sm:hidden">
          Back to home
        </Link>
      </div>
    </footer>
  );
}

function MarketingAside({
  initialX = -18,
  heading = "Understand the system behind every line of code.",
}: {
  initialX?: number;
  heading?: string;
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: initialX }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="hidden min-w-0 flex-col justify-center py-8 lg:flex"
    >
      <p className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
        <span className="size-1.5 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_14%,transparent)]" />
        OS.learn <span className="text-muted-foreground/60">/</span> The kernel track
      </p>

      <h1 className="mt-7 max-w-xl text-balance text-[clamp(2.7rem,4vw,3.8rem)] font-medium leading-[1.04] tracking-[-0.055em]">
        {heading}
      </h1>

      <p className="mt-5 max-w-lg text-pretty text-base leading-7 text-muted-foreground">
        Learn how computers really work with a guided, hands-on course in
        processes, memory, filesystems, and more.
      </p>

      <div className="mt-8 grid max-w-lg grid-cols-3 divide-x divide-border/80 rounded-2xl border border-border/80 bg-card/55 py-4 shadow-sm backdrop-blur-sm">
        {COURSE_HIGHLIGHTS.map(({ icon: Icon, title }) => (
          <div key={title} className="flex flex-col items-center gap-2 px-2 text-center">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-tight text-foreground/85">{title}</span>
          </div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative mt-8 max-w-lg overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/80 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.4)] backdrop-blur-xl"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">A guided learning path</p>
            <p className="mt-1 text-sm font-semibold tracking-tight">From foundations to internals</p>
          </div>
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">10 MODULES</span>
        </div>

        <div className="relative mt-5 space-y-2">
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><span className="size-2 rounded-full bg-current" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium">OS foundations</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">Core concepts and system calls</p>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">01</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/[0.06] px-3 py-2.5 shadow-sm">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Terminal className="size-3.5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold">Processes &amp; threads</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">Lessons, diagrams, and a practice lab</p>
            </div>
            <span className="font-mono text-[10px] font-medium text-primary">02</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground"><span className="size-1.5 rounded-full bg-current" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">Memory &amp; storage</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground/80">Build on each idea as you go</p>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">03</span>
          </div>
        </div>
      </motion.div>
    </motion.aside>
  );
}

export function AuthLayout() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const isRecoveryRoute = isPasswordResetPath(pathname);

  if (!loading && user && !isRecoveryRoute) {
    const defaultTarget = isAdmin ? "/admin" : "/dashboard";
    const callbackUrl = searchParams.get("callbackUrl");
    const target = isPasswordRecovery
      ? "/reset-password"
      : callbackUrl
        ? safeRedirectPath(callbackUrl, defaultTarget)
        : defaultTarget;
    return <Navigate to={target} replace />;
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <AuthBackdrop />

      <AuthHeader />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-8 sm:py-10 lg:py-8">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(26rem,0.92fr)] lg:gap-16">
          <MarketingAside
            heading={
              isRecoveryRoute
                ? "Your learning journey is waiting."
                : undefined
            }
          />

          <div className="mx-auto w-full min-w-0 max-w-[30rem] lg:mx-auto">
            <Outlet />
          </div>
        </div>
      </main>

      <AuthFooter />
    </div>
  );
}

export function AuthSplitLayout() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const isRecoveryRoute = isPasswordResetPath(pathname);

  if (!loading && user && !isRecoveryRoute) {
    const defaultTarget = isAdmin ? "/admin" : "/dashboard";
    const callbackUrl = searchParams.get("callbackUrl");
    const target = isPasswordRecovery
      ? "/reset-password"
      : callbackUrl
        ? safeRedirectPath(callbackUrl, defaultTarget)
        : defaultTarget;
    return <Navigate to={target} replace />;
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <AuthBackdrop />

      <AuthHeader />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-8 sm:py-10 lg:py-8">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(26rem,0.92fr)] lg:gap-16">
          <div className="mx-auto w-full min-w-0 max-w-[30rem] lg:mx-0">
            <Outlet />
          </div>

          <MarketingAside initialX={18} />
        </div>
      </main>

      <AuthFooter />
    </div>
  );
}

export function AuthPage() {
  const { pathname, search } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode: "login" | "register" = pathname.startsWith("/register")
    ? "register"
    : "login";

  const [step, setStep] = useState<RegistrationStep>("details");
  const [sharedEmail, setSharedEmail] = useState("");
  const [panelHeight, setPanelHeight] = useState<number | undefined>(undefined);

  const loginPanelRef = useRef<HTMLDivElement>(null);
  const registerPanelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const loginEl = loginPanelRef.current;
    const registerEl = registerPanelRef.current;
    if (!loginEl || !registerEl) return;

    const syncMaxHeight = mode === "login" || step === "details";

    const measure = () => {
      const loginHeight = loginEl.getBoundingClientRect().height;
      const registerHeight = registerEl.getBoundingClientRect().height;
      const nextHeight = syncMaxHeight
        ? Math.max(loginHeight, registerHeight)
        : registerHeight;
      if (nextHeight > 0) {
        setPanelHeight(nextHeight);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(loginEl);
    observer.observe(registerEl);
    return () => observer.disconnect();
  }, [mode, step]);

  function handleSelectMode(next: "login" | "register") {
    if (next === mode) return;
    setStep("details");
    const target = next === "register" ? "/register" : "/login";
    navigate(`${target}${search}`, { replace: true });
  }

  const callbackUrl = searchParams.get("callbackUrl") ?? undefined;
  const error = searchParams.get("error") ?? undefined;
  const showTabs = mode === "login" || step === "details";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      <Card className="relative w-full overflow-hidden rounded-[1.75rem] border-border/70 bg-card/95 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.34)] backdrop-blur-xl transition-shadow duration-300 hover:shadow-[0_32px_90px_-36px_rgba(15,23,42,0.4)] dark:shadow-[0_28px_80px_-36px_rgba(0,0,0,0.72)] dark:hover:shadow-[0_32px_90px_-36px_rgba(0,0,0,0.8)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />

        <CardHeader className="space-y-3 px-6 pt-2 sm:px-8 sm:pt-2.5">
          {showTabs ? (
            <AuthModeTabs active={mode} onSelect={handleSelectMode} />
          ) : null}
          <div className="overflow-hidden">
            <div
              className={cn(
                "flex w-[200%] items-start transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                mode === "register" ? "-translate-x-1/2" : "translate-x-0",
              )}
            >
              <div
                className="w-1/2 space-y-1.5 pr-4"
                aria-hidden={mode !== "login"}
              >
                <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                  <h2>Welcome back</h2>
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground">
                  Sign in to keep your progress and pick up where you left off.
                </CardDescription>
              </div>
              <div
                className="w-1/2 space-y-1.5 pl-4"
                aria-hidden={mode !== "register"}
              >
                <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                  <h2>
                    {step === "details"
                      ? "Create your account"
                      : step === "verify"
                        ? "Verify your email"
                        : "Email verified"}
                  </h2>
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground">
                  {step === "details"
                    ? "One account for every lesson, challenge, and milestone."
                    : step === "verify"
                      ? "Enter the verification code we sent to your inbox."
                      : "Your account is ready for its first lesson."}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-4.5 pb-2.5 sm:px-6.5">
          <div
            className="overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={panelHeight !== undefined ? { height: panelHeight } : undefined}
          >
            <div
              className={cn(
                "flex w-[200%] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                showTabs ? "items-stretch" : "items-start",
                mode === "register" ? "-translate-x-1/2" : "translate-x-0",
              )}
            >
              <div
                ref={loginPanelRef}
                inert={mode !== "login" || undefined}
                aria-hidden={mode !== "login"}
                className="flex w-1/2 flex-col overflow-hidden p-1.5"
              >
                <LoginForm
                  callbackUrl={callbackUrl}
                  initialError={error}
                  email={sharedEmail}
                  onEmailChange={setSharedEmail}
                />
              </div>
              <div
                ref={registerPanelRef}
                inert={mode !== "register" || undefined}
                aria-hidden={mode !== "register"}
                className="w-1/2 overflow-hidden p-1.5"
              >
                <RegisterForm
                  onStepChange={setStep}
                  email={sharedEmail}
                  onEmailChange={setSharedEmail}
                />
              </div>
            </div>
          </div>
        </CardContent>

        {showTabs ? (
          <CardFooter className="border-t border-border/60 bg-muted/25 px-6 py-3.5 text-xs text-muted-foreground sm:px-8">
            <div className="w-full overflow-hidden">
              <div
                className={cn(
                  "flex w-[200%] items-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                  mode === "register" ? "-translate-x-1/2" : "translate-x-0",
                )}
              >
                <div
                  inert={mode !== "login" || undefined}
                  aria-hidden={mode !== "login"}
                  className="w-1/2 text-center"
                >
                  <p>
                    New to OS.learn?{" "}
                    <button
                      type="button"
                      onClick={() => handleSelectMode("register")}
                      className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      Create a free account
                    </button>
                  </p>
                </div>
                <div
                  inert={mode !== "register" || undefined}
                  aria-hidden={mode !== "register"}
                  className="w-1/2 text-center"
                >
                  <p>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => handleSelectMode("login")}
                      className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      Sign in
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </CardFooter>
        ) : null}
      </Card>
    </motion.div>
  );
}

export function LoginPage() {
  return <AuthPage />;
}

export function RegisterPage() {
  return <AuthPage />;
}

const RESET_COPY: Record<
  PasswordResetStep,
  { title: string; description: string }
> = {
  request: {
    title: "Reset your password",
    description: "Enter your email and we will send a verification code.",
  },
  verify: {
    title: "Enter reset code",
    description: "Confirm the verification code sent to your inbox.",
  },
  reset: {
    title: "Choose a new password",
    description: "Set a strong password to secure your OS.learn account.",
  },
  done: {
    title: "Password updated",
    description: "Your account is ready. Sign in with your new password.",
  },
};

function resolveInitialEmail(
  state: unknown,
  searchParams: URLSearchParams,
): string {
  const stateEmail = (state as { email?: unknown } | null)?.email;
  if (typeof stateEmail === "string") return stateEmail;
  return searchParams.get("email") ?? "";
}

function PasswordResetCard({
  initialStep,
  initialEmail,
}: {
  initialStep: PasswordResetStep;
  initialEmail: string;
}) {
  const [step, setStep] = useState<PasswordResetStep>(initialStep);
  const copy = RESET_COPY[step];

  return (
    <Card className="animate-os-fade-up relative w-full overflow-hidden rounded-2xl border-border/70 bg-card/95 shadow-[0_24px_70px_-32px_rgba(15,23,42,0.28)] backdrop-blur-xl dark:shadow-[0_24px_70px_-32px_rgba(0,0,0,0.65)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
      />

      <CardHeader className="space-y-1.5 px-6 pt-5 sm:px-8 sm:pt-6">
        <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
          <h2>{copy.title}</h2>
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          {copy.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6 pb-5 sm:px-8">
        <ForgotPasswordForm
          initialStep={initialStep}
          initialEmail={initialEmail}
          onStepChange={setStep}
        />
      </CardContent>

      {step === "request" || step === "verify" ? (
        <CardFooter className="justify-center border-t border-border/60 bg-muted/25 px-6 py-3.5 text-xs text-muted-foreground sm:px-8">
          <p>
            Remembered your password?{" "}
            <Link
              to="/login"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </CardFooter>
      ) : null}
    </Card>
  );
}

export function ForgotPasswordPage() {
  const { isPasswordRecovery } = useAuth();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const initialEmail = resolveInitialEmail(state, searchParams);
  const initialStep: PasswordResetStep = isPasswordRecovery
    ? "reset"
    : "request";

  return (
    <PasswordResetCard
      initialStep={initialStep}
      initialEmail={initialEmail}
    />
  );
}

export function ResetPasswordPage() {
  const { user, isPasswordRecovery, loading } = useAuth();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const initialEmail = resolveInitialEmail(state, searchParams);

  if (loading) {
    return (
      <Card className="animate-os-fade-up relative w-full overflow-hidden rounded-2xl border-border/70 bg-card/95 shadow-[0_24px_70px_-32px_rgba(15,23,42,0.28)] backdrop-blur-xl dark:shadow-[0_24px_70px_-32px_rgba(0,0,0,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />
        <CardContent className="flex items-center justify-center gap-2 px-6 py-12 text-sm text-muted-foreground sm:px-8">
          <Loader2 className="size-4 animate-spin" />
          Checking recovery session...
        </CardContent>
      </Card>
    );
  }

  const initialStep: PasswordResetStep =
    isPasswordRecovery || Boolean(user) ? "reset" : "request";

  return (
    <PasswordResetCard
      initialStep={initialStep}
      initialEmail={initialEmail}
    />
  );
}
