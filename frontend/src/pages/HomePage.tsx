import { Navigate } from "react-router-dom";

import { Cta } from "@/components/landing/cta";
import { CurriculumPreview } from "@/components/landing/curriculum-preview";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { LearningMethod } from "@/components/landing/learning-method";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/lib/auth-context";

export function HomePage() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();

  if (loading) {
    return (
      <main
        className="grid min-h-dvh place-items-center bg-background px-6 text-sm text-muted-foreground"
        role="status"
      >
        Loading OS Learn...
      </main>
    );
  }

  if (user) {
    return (
      <Navigate
        to={isPasswordRecovery ? "/reset-password" : isAdmin ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  return (
    <div className="landing-page flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <LearningMethod />
        <CurriculumPreview />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}
