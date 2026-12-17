import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { Cta } from "@/components/landing/cta";
import { CurriculumPreview } from "@/components/landing/curriculum-preview";
import { Contributors } from "@/components/landing/contributors";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/lib/auth-context";

export function HomePage() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const isAuthenticated = Boolean(user);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (isPasswordRecovery) {
        navigate("/reset-password", { replace: true });
        return;
      }
      navigate(isAdmin ? "/admin" : "/dashboard", { replace: true });
    }
  }, [loading, isAuthenticated, isAdmin, isPasswordRecovery, navigate]);

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll(".landing-page .reveal"));
    if (targets.length === 0) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      targets.forEach((el) => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <CurriculumPreview />
        <Contributors />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}
