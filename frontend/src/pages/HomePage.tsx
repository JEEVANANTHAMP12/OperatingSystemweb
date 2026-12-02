import { Cta } from "@/components/landing/cta";
import { CurriculumPreview } from "@/components/landing/curriculum-preview";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <CurriculumPreview />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}
