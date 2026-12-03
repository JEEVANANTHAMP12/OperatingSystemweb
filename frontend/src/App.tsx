import { BrowserRouter, Route, Routes } from "react-router-dom";

import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/lib/auth-context";
import { ProtectedLayout } from "@/src/components/ProtectedLayout";
import { ChallengeRunner } from "@/src/components/challenge/ChallengeRunner";
import { AdminPage } from "@/src/pages/AdminPage";
import { AuthCallbackPage } from "@/src/pages/AuthCallbackPage";
import { AuthLayout, LoginPage, RegisterPage } from "@/src/pages/AuthPages";
import { DashboardPage } from "@/src/pages/DashboardPage";
import { HomePage } from "@/src/pages/HomePage";
import { LearnPage } from "@/src/pages/LearnPage";
import { LessonPage } from "@/src/pages/LessonPage";
import { NotFoundPage } from "@/src/pages/NotFoundPage";
import { ProfilePage } from "@/src/pages/ProfilePage";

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
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/profile/:username" element={<ProfilePage />} />
            </Route>

            <Route element={<ProtectedLayout section="learn" />}>
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/:slug" element={<LessonPage />} />
              <Route path="/challenge/:slug" element={<ChallengeRunner />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
