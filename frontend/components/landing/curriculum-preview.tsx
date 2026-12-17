import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import { BlurFade } from "@/components/magicui/blur-fade";
import { BorderBeam } from "@/components/magicui/border-beam";
import { MagicCard } from "@/components/magicui/magic-card";
import curriculumManifest from "@/content/curriculum.json";
import { cn } from "@/lib/utils";

type ManifestModule = {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
};

function stripModulePrefix(title: string): string {
  return title.replace(/^Module\s+\d+\s*:\s*/i, "");
}

export function CurriculumPreview() {
  const modules = [...(curriculumManifest.modules as ManifestModule[])].sort(
    (a, b) => a.order - b.order,
  );

  return (
    <section id="curriculum" className="px-3 py-12 sm:px-6 lg:px-8">
      <div className="reveal mx-auto max-w-[1200px] rounded-[32px] border border-[var(--landing-border)] bg-[var(--landing-surface)] px-5 py-14 sm:px-10 sm:py-20">
        <SectionHeading
          eyebrow="Complete Syllabus"
          title="10 modules from bare metal to kernel protection."
          description="Follow a structured sequence of lessons and interactive checkpoints — every core operating systems topic unlocked and free."
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {modules.map((mod, idx) => {
            const isStarter = mod.order === 1;
            const orderLabel = String(mod.order).padStart(2, "0");

            return (
              <BlurFade key={mod.id} delay={Math.min(idx * 0.04, 0.28)}>
                <MagicCard
                  className={cn(
                    "group relative h-full rounded-[22px] border transition-all duration-200 hover:-translate-y-0.5",
                    isStarter
                      ? "border-[#3b82f6] bg-[var(--landing-card)] shadow-md ring-2 ring-[#dbeafe] dark:ring-blue-500/25"
                      : "border-[var(--landing-border)] bg-[var(--landing-card)]/90 shadow-xs hover:border-[#3b82f6]/50 hover:shadow-md",
                  )}
                >
                  {isStarter && (
                    <BorderBeam duration={8} colorFrom="#2563eb" colorTo="#60a5fa" />
                  )}
                  <Link
                    to={`/learn/${mod.slug}`}
                    className="flex h-full flex-col justify-between p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold",
                            isStarter
                              ? "bg-[#2563eb] text-white"
                              : "bg-[var(--landing-surface-soft)] text-[var(--landing-blue-ink)]",
                          )}
                        >
                          <span>Module {orderLabel}</span>
                          {isStarter && <span>&bull; Start Here</span>}
                        </span>

                        <ArrowUpRight className="size-4 text-[var(--landing-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--landing-blue)]" />
                      </div>

                      <h3 className="landing-display mt-4 text-lg font-medium tracking-[-0.02em] text-[var(--landing-ink)] sm:text-[19px]">
                        {stripModulePrefix(mod.title)}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--landing-muted)]">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-1.5 text-xs font-medium text-[var(--landing-blue-ink)]">
                      <span>Open module</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                </MagicCard>
              </BlurFade>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/learn"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--landing-btn-bg)] px-6 text-sm font-medium text-[var(--landing-btn-fg)] shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <BookOpen className="size-4" />
            <span>Open Full Course Workspace</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
