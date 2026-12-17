import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check } from "lucide-react";

import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { useAuth } from "@/lib/auth-context";

export function Cta() {
  const { user, isAdmin } = useAuth();
  const isAuthenticated = Boolean(user);
  const primaryHref = isAuthenticated
    ? isAdmin
      ? "/admin"
      : "/dashboard"
    : "/register";

  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6 sm:pb-24">
      <div className="reveal relative flex flex-col justify-between gap-8 overflow-hidden rounded-[32px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] px-6 py-12 sm:px-12 sm:py-16 lg:flex-row lg:items-center">
        <DotPattern
          spacing={26}
          className="opacity-50 [mask-image:radial-gradient(520px_circle_at_right,white,transparent)]"
        />
        <BorderBeam duration={10} colorFrom="#3b82f6" colorTo="#60a5fa" />
        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center rounded-full bg-[var(--landing-blue-soft)] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase">
            Start Building Intuition
          </span>
          <h2 className="landing-display mt-4 text-balance text-3xl font-medium tracking-[-0.03em] text-[var(--landing-ink)] sm:text-[40px] sm:leading-[1.12]">
            Ready to look inside the kernel?
          </h2>
          <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--landing-muted)] sm:text-[16px]">
            Master processes, CPU schedulers, page tables, locks, and file
            systems at your own pace with synced checkpoints.
          </p>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--landing-muted)]">
            {[
              "100% Free Course",
              "No VM Setup Required",
              "Synced Across Devices",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-500" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-3">
          <Link
            to={primaryHref}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--landing-btn-bg)] px-7 text-[14px] font-medium text-[var(--landing-btn-fg)] shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <span>
              {isAuthenticated ? "Open Dashboard" : "Create Free Account"}
            </span>
            <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/learn"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)] px-6 text-[14px] font-medium text-[var(--landing-ink)] shadow-xs transition-colors hover:bg-[var(--landing-surface)]"
          >
            <BookOpen className="size-4 text-[var(--landing-blue)]" />
            <span>Browse Lessons</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
