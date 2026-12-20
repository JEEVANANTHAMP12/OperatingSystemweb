import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from "react";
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
          className="grid min-h-dvh place-items-center bg-background px-6 text-center"
          role="alert"
        >
          <div className="max-w-md">
            <h1 className="text-xl font-semibold">This page couldn't load</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Reload page
            </button>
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
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<AuthLayout />}>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/update-password" element={<ResetPasswordPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/contributing" element={<ContributingPage />} />

          <Route path="/learn" element={<LearnPage />} />
          <Route path="/learn/:slug" element={<LearnPage />} />
          <Route path="/dashboard" element={<Navigate to="/learn" replace />} />
          <Route path="/curriculum" element={<Navigate to="/learn" replace />} />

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
          <AppRoutes />
          <CookieConsentBanner />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
