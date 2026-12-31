import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, PlugZap, RefreshCw } from "lucide-react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "@/components/auth-provider";
import { CookieConsentBanner } from "@/components/cookie-consent";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/lib/auth-context";

const AdminOnlyLayout = lazy(() =>
  import("@/src/components/AdminOnlyLayout").then(({ AdminOnlyLayout }) => ({
    default: AdminOnlyLayout,
  })),
);
const ProtectedLayout = lazy(() =>
  import("@/src/components/ProtectedLayout").then(({ ProtectedLayout }) => ({
    default: ProtectedLayout,
  })),
);
const AdminAnalyticsPage = lazy(() =>
  import("@/src/pages/admin/AdminAnalyticsPage").then(
    ({ AdminAnalyticsPage }) => ({ default: AdminAnalyticsPage }),
  ),
);
const AdminDashboardPage = lazy(() =>
  import("@/src/pages/admin/AdminDashboardPage").then(
    ({ AdminDashboardPage }) => ({ default: AdminDashboardPage }),
  ),
);
const AdminEmailsPage = lazy(() =>
  import("@/src/pages/admin/AdminEmailsPage").then(({ AdminEmailsPage }) => ({
    default: AdminEmailsPage,
  })),
);
const AdminSystemPage = lazy(() =>
  import("@/src/pages/admin/AdminSystemPage").then(({ AdminSystemPage }) => ({
    default: AdminSystemPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import("@/src/pages/admin/AdminUsersPage").then(({ AdminUsersPage }) => ({
    default: AdminUsersPage,
  })),
);
const AuthCallbackPage = lazy(() =>
  import("@/src/pages/AuthCallbackPage").then(({ AuthCallbackPage }) => ({
    default: AuthCallbackPage,
  })),
);
import {
  AuthLayout,
  ForgotPasswordPage,
  ResetPasswordPage,
} from "@/src/pages/AuthPages";
const LoginPage = lazy(() =>
  import("@/src/pages/LoginPage").then(({ LoginPage }) => ({
    default: LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import("@/src/pages/RegisterPage").then(({ RegisterPage }) => ({
    default: RegisterPage,
  })),
);
const HomePage = lazy(() =>
  import("@/src/pages/HomePage").then(({ HomePage }) => ({ default: HomePage })),
);
const LearnPage = lazy(() =>
  import("@/src/pages/LearnPage").then(({ LearnPage }) => ({
    default: LearnPage,
  })),
);
const NotFoundPage = lazy(() =>
  import("@/src/pages/NotFoundPage").then(({ NotFoundPage }) => ({
    default: NotFoundPage,
  })),
);
const ProfilePage = lazy(() =>
  import("@/src/pages/ProfilePage").then(({ ProfilePage }) => ({
    default: ProfilePage,
  })),
);
const PrivacyPolicyPage = lazy(() =>
  import("@/src/pages/PrivacyPolicyPage").then(({ PrivacyPolicyPage }) => ({
    default: PrivacyPolicyPage,
  })),
);
const TermsOfServicePage = lazy(() =>
  import("@/src/pages/TermsOfServicePage").then(({ TermsOfServicePage }) => ({
    default: TermsOfServicePage,
  })),
);
const CookiePolicyPage = lazy(() =>
  import("@/src/pages/CookiePolicyPage").then(({ CookiePolicyPage }) => ({
    default: CookiePolicyPage,
  })),
);
const ContributingPage = lazy(() =>
  import("@/src/pages/ContributingPage").then(({ ContributingPage }) => ({
    default: ContributingPage,
  })),
);
const PracticePage = lazy(() =>
  import("@/src/pages/PracticePage").then(({ PracticePage }) => ({
    default: PracticePage,
  })),
);
const VerifyCertificatePage = lazy(() =>
  import("@/src/pages/VerifyCertificatePage").then(
    ({ VerifyCertificatePage }) => ({
      default: VerifyCertificatePage,
    }),
  ),
);

/** Admins see their profile inside the console shell; learners stay here. */
function ProfileRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Navigate to="/admin/profile" replace /> : <ProfilePage />;
}

function RouteLoading() {
  return (
    <main
      className="grid min-h-dvh place-items-center bg-background px-6 text-sm text-muted-foreground"
      role="status"
    >
      Loading page...
    </main>
  );
}

class RouteErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Route failed to render", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#eef6ef] px-4 py-10 font-['Figtree',system-ui,sans-serif] text-[#1f2a24] dark:bg-background dark:text-foreground"
          role="alert"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 size-[360px] rounded-full bg-[#ff7a59]/15 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-1/4 size-[340px] rounded-full bg-[#2fa866]/15 blur-[90px]"
          />

          {/* Floating animated icon badges */}
          <div
            aria-hidden="true"
            className="animate-os-float pointer-events-none absolute left-[12%] top-[20%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#ffd8c7] bg-[#fff1ec] text-[#c2410c] shadow-sm md:flex dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-200"
          >
            <PlugZap className="size-6" />
          </div>
          <div
            aria-hidden="true"
            style={{ animationDelay: "1.4s" }}
            className="animate-os-float pointer-events-none absolute bottom-[22%] right-[12%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#f5d98b] bg-[#fff4d6] text-[#8a5a00] shadow-sm md:flex dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
          >
            <AlertTriangle className="size-6" />
          </div>

          <div className="animate-os-pop-in relative z-10 flex w-full max-w-[500px] flex-col items-center rounded-[28px] border-2 border-b-[6px] border-solid border-[#d6e6d9] bg-white px-6 py-10 text-center shadow-[0px_24px_60px_-24px_rgba(31,42,36,0.2)] sm:px-10 sm:py-12 dark:border-border dark:bg-card">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-solid border-[#ffd8c7] bg-[#fff1ec] px-3.5 py-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium uppercase tracking-[0.14em] text-[#c2410c] dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-200">
              Runtime hiccup
            </span>

            {/* Animated worried coral blob mascot */}
            <svg
              className="animate-os-float mt-6 h-[92px] w-[78px]"
              viewBox="0 0 64 76"
              aria-hidden="true"
            >
              <path
                d="M32 6c15.2 0 25.2 10.8 25.2 26 0 16.2-10.6 26.2-25.8 26.2S6.8 48.4 6.8 33.2 17.2 6 32 6"
                fill="#ff7a59"
              />
              <ellipse cx="24" cy="30" rx="3.4" ry="4.1" fill="#1f2a24" />
              <ellipse cx="40" cy="30" rx="3.4" ry="4.1" fill="#1f2a24" />
              <circle cx="25.2" cy="28.6" r="1.2" fill="#ffffff" />
              <circle cx="41.2" cy="28.6" r="1.2" fill="#ffffff" />
              <path
                d="M25 44q7-5 14 0"
                fill="none"
                stroke="#1f2a24"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <rect
                x="14"
                y="64"
                width="36"
                height="5"
                rx="2.5"
                fill="#1f2a24"
                opacity="0.14"
              />
            </svg>

            <h1 className="mt-5 text-balance font-['Gabarito',system-ui,sans-serif] text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-[#1f2a24] sm:text-[32px] sm:leading-[38px] dark:text-foreground">
              This page couldn&apos;t load
            </h1>
            <p className="mx-auto mt-2.5 max-w-[36ch] text-[15.5px] leading-[24px] text-[#5b6b62] dark:text-muted-foreground">
              A process hit an unexpected snag while rendering. Reload to give
              it a fresh start.
            </p>

            <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-b-4 border-solid border-[#46a302] bg-[#58cc02] px-6 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2"
              >
                <RefreshCw
                  className="size-4 stroke-[2.5] transition-transform duration-500 group-hover:rotate-180"
                  aria-hidden="true"
                />
                <span>Reload page</span>
              </button>
              <a
                href="/"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-6 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold text-[#1f2a24] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2fa866] dark:border-border dark:bg-card dark:text-foreground"
              >
                <ArrowLeft className="size-4 stroke-[2.5]" aria-hidden="true" />
                <span>Back home</span>
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

const RESET_PASSWORD_PATHS = [
  "/forgot-password",
  "/reset-password",
  "/update-password",
  "/auth/reset-password",
] as const;

const ROUTE_TITLES: Record<string, string> = {
  "/": "OSLearn — Free Interactive Operating Systems Course",
  "/login": "Sign In — OSLearn",
  "/register": "Create Account — OSLearn",
  "/forgot-password": "Reset Password — OSLearn",
  "/reset-password": "Set New Password — OSLearn",
  "/update-password": "Set New Password — OSLearn",
  "/auth/reset-password": "Set New Password — OSLearn",
  "/auth/callback": "Signing In — OSLearn",
  "/privacy": "Privacy Policy — OSLearn",
  "/terms": "Terms of Service — OSLearn",
  "/cookies": "Cookie Policy — OSLearn",
  "/contributing": "Contributing — OSLearn",
  "/verify": "Verify Certificate — OSLearn",
  "/practice": "Practice Hub — OSLearn",
  "/profile": "Your Profile — OSLearn",
  "/admin": "Admin Console — OSLearn",
  "/admin/users": "Users — Admin — OSLearn",
  "/admin/analytics": "Analytics — Admin — OSLearn",
  "/admin/emails": "Emails — Admin — OSLearn",
  "/admin/system": "System — Admin — OSLearn",
  "/admin/profile": "Profile — Admin — OSLearn",
};

function RouteTitleManager() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/learn")) {
    return null; // LearnPage sets the dynamic lesson title.
  }
  const nextTitle =
    pathname.startsWith("/verify/")
      ? "Verify Certificate — OSLearn"
      : ROUTE_TITLES[pathname] ?? "Page Not Found — OSLearn";
  if (typeof document !== "undefined" && document.title !== nextTitle) {
    document.title = nextTitle;
  }
  return null;
}

function AppRoutes() {
  const location = useLocation();
  const isAuthTabRoute =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register");
  const isResetRoute = RESET_PASSWORD_PATHS.some(
    (path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`),
  );
  const boundaryKey = isAuthTabRoute
    ? "/auth"
    : isResetRoute
      ? "/reset-password"
      : location.key;

  return (
    <RouteErrorBoundary resetKey={boundaryKey}>
      <Suspense fallback={<RouteLoading />}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/signin" element={<Navigate to="/login" replace />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/signup" element={<Navigate to="/register" replace />} />
          <Route element={<AuthLayout />}>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/update-password" element={<ResetPasswordPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/contributing" element={<ContributingPage />} />
          <Route path="/contribute" element={<Navigate to="/contributing" replace />} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />
          <Route path="/certificates" element={<Navigate to="/verify" replace />} />

          <Route path="/learn" element={<LearnPage />} />
          <Route path="/learn/:slug" element={<LearnPage />} />
          <Route path="/browse" element={<Navigate to="/learn" replace />} />
          <Route path="/lessons" element={<Navigate to="/learn" replace />} />
          <Route path="/dashboard" element={<Navigate to="/learn" replace />} />
          <Route path="/curriculum" element={<Navigate to="/learn" replace />} />
          <Route path="/labs" element={<Navigate to="/practice" replace />} />
          <Route path="/simulators" element={<Navigate to="/practice" replace />} />

          <Route element={<ProtectedLayout requireAuth={false} />}>
            <Route path="/practice" element={<PracticePage />} />
          </Route>

          <Route element={<ProtectedLayout />}>
            <Route path="/profile" element={<ProfileRoute />} />
          </Route>

          <Route element={<AdminOnlyLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            <Route path="/admin/emails" element={<AdminEmailsPage />} />
            <Route path="/admin/system" element={<AdminSystemPage />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

export function App() {
  return (
    <ThemeProvider defaultTheme="light" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <BrowserRouter>
          <RouteTitleManager />
          <AppRoutes />
          <CookieConsentBanner />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
