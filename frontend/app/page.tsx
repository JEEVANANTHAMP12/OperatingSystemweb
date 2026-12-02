import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { Features } from "@/components/landing/features";
import { CurriculumPreview } from "@/components/landing/curriculum-preview";
import { Cta } from "@/components/landing/cta";

export default function HomePage() {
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
