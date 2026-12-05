import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { AdminOnlyLayout } from "@/src/components/AdminOnlyLayout";
import { ProtectedLayout } from "@/src/components/ProtectedLayout";
import { ChallengeRunner } from "@/src/components/challenge/ChallengeRunner";
import { AdminAnalyticsPage } from "@/src/pages/admin/AdminAnalyticsPage";
import { AdminDashboardPage } from "@/src/pages/admin/AdminDashboardPage";
import { AdminSystemPage } from "@/src/pages/admin/AdminSystemPage";
import { AdminUsersPage } from "@/src/pages/admin/AdminUsersPage";
import { AuthCallbackPage } from "@/src/pages/AuthCallbackPage";
import { AuthLayout, LoginPage, RegisterPage } from "@/src/pages/AuthPages";
import { CurriculumPage } from "@/src/pages/CurriculumPage";
import { DashboardPage } from "@/src/pages/DashboardPage";
import { HomePage } from "@/src/pages/HomePage";
import { LearnPage } from "@/src/pages/LearnPage";
import { NotFoundPage } from "@/src/pages/NotFoundPage";
import { ProfilePage } from "@/src/pages/ProfilePage";

/** Admins see their profile inside the console shell; learners stay here. */
function ProfileRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Navigate to="/admin/profile" replace /> : <ProfilePage />;
}

export function App() {
  return (
    <ThemeProvider defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />

            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            <Route element={<ProtectedLayout section="dashboard" />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfileRoute />} />
            </Route>

            <Route element={<AdminOnlyLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/system" element={<AdminSystemPage />} />
              <Route path="/admin/profile" element={<ProfilePage />} />
            </Route>

            <Route element={<ProtectedLayout section="learn" />}>
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/:slug" element={<LearnPage />} />
              <Route path="/curriculum" element={<CurriculumPage />} />
              <Route path="/challenge/:slug" element={<ChallengeRunner />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
