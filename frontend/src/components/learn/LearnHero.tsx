import type { ReactNode } from "react";
import { ArrowLeft, Terminal } from "lucide-react";
import { Link } from "react-router-dom";

function WindowsMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#0F7BD4"
        d="M3 5.4 10.3 4.4v7H3zM11.3 4.2 21 2.8v8.6h-9.7zM3 12.6h7.3v7L3 18.6zM11.3 12.6H21v8.6l-9.7-1.3z"
      />
    </svg>
  );
}

function AppleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M16.7 12.7c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 3 2.3 1.2-.1 1.7-.8 3.1-.8 1.5 0 1.9.8 3.1.8 1.3 0 2.1-1.1 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.3-.9-2.3-3.5zM14.5 5.9c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.4-.6.7-1.2 1.9-1 3 1 .1 2.1-.6 2.8-1.4z"
      />
    </svg>
  );
}

function LinuxMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <ellipse cx="16" cy="19" rx="8" ry="10" fill="#151515" />
      <ellipse cx="16" cy="20.5" rx="5.1" ry="7.6" fill="#fff" />
      <path
        d="M10.4 24.5c.9 1.6 2.9 2.5 5.6 2.5s4.7-.9 5.6-2.5c-1.1.3-2.5.5-5.6.5s-4.5-.2-5.6-.5z"
        fill="#F5A623"
      />
      <ellipse cx="11.1" cy="27.4" rx="3.2" ry="1.5" fill="#F5A623" />
      <ellipse cx="20.9" cy="27.4" rx="3.2" ry="1.5" fill="#F5A623" />
      <ellipse cx="13" cy="11.1" rx="2.4" ry="3" fill="#fff" />
      <ellipse cx="19" cy="11.1" rx="2.4" ry="3" fill="#fff" />
      <circle cx="13.3" cy="11.3" r="1" fill="#151515" />
      <circle cx="18.7" cy="11.3" r="1" fill="#151515" />
      <path
        d="M14.4 14.1h3.2l-1.6 2.6z"
        fill="#F5A623"
        stroke="#F5A623"
        strokeLinejoin="round"
      />
      <path
        d="M9.2 8.6c.4-2.5 1.2-4.3 2.4-5.4 1-1 2.5-1.5 4.4-1.5s3.4.5 4.4 1.5c1.2 1.1 2 2.9 2.4 5.4-1.1-1.1-2.2-1.7-3.3-1.9-1.2-.2-2.3-.2-3.5-.2s-2.3 0-3.5.2c-1.1.2-2.2.8-3.3 1.9z"
        fill="#151515"
      />
    </svg>
  );
}

type FloatBadgeProps = {
  children: ReactNode;
  className: string;
  delay?: string;
};

function FloatBadge({ children, className, delay }: FloatBadgeProps) {
  return (
    <span
      className={`absolute grid place-items-center rounded-2xl border border-black/5 bg-white shadow-[0_18px_45px_-18px_rgba(15,23,42,0.45)] dark:border-white/10 dark:bg-slate-900 ${className}`}
      style={{ animationDelay: delay }}
    >
      {children}
    </span>
  );
}

export function LearnHero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.10),transparent_55%),radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.10),transparent_55%)]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35] [mask-image:radial-gradient(ellipse_at_top,black_5%,transparent_70%)]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pb-12">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span className="grid size-6 place-items-center rounded-full border border-border bg-background/80 shadow-sm">
            <ArrowLeft className="size-3.5" />
          </span>
          Back to Dashboard
        </Link>

        <div className="mt-7 max-w-2xl lg:mt-9">
          <h1 className="text-balance text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
            Learn Operating Systems
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
            Explore concepts, watch lessons and strengthen your understanding.
          </p>
        </div>

        <div className="pointer-events-none absolute -right-4 top-1/2 hidden h-[210px] w-[440px] -translate-y-1/2 xl:block xl:right-2">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_60%_45%,rgba(99,102,241,0.16),transparent_62%)]" />
          <div className="absolute right-24 top-0 size-48 rounded-full border border-border/60" />
          <div className="absolute right-36 top-8 size-32 rounded-full border border-border/50" />

          {/* Laptop */}
          <div className="absolute right-10 top-0 w-[250px] rotate-[-5deg]">
            <div className="rounded-[18px] border-[7px] border-slate-800 bg-slate-950 p-[5px] shadow-[0_34px_70px_-30px_rgba(15,23,42,0.65)] dark:border-slate-700">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(129,140,248,0.30),transparent_58%)]" />
                <div className="absolute inset-0 bg-grid opacity-[0.12]" />
                <div className="relative flex h-full flex-col justify-center px-6">
                  <span className="flex size-7 items-center justify-center rounded-md bg-indigo-500/20 ring-1 ring-indigo-400/30">
                    <Terminal className="size-4 text-indigo-300" />
                  </span>
                  <p className="mt-3 font-mono text-[10px] text-indigo-200/70">
                    $ uname -a
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-emerald-300/80">
                    Linux os-learn 6.8.0
                  </p>
                  <p className="font-mono text-[10px] text-slate-400">
                    x86_64 GNU/Linux
                  </p>
                </div>
              </div>
            </div>
            <div className="mx-auto h-2.5 w-[111%] -translate-x-[5%] rounded-b-[14px] bg-gradient-to-b from-slate-300 to-slate-500 shadow-lg dark:from-slate-600 dark:to-slate-800" />
            <div className="mx-auto h-1 w-24 rounded-b-full bg-slate-500/60 dark:bg-slate-700" />
          </div>

          <FloatBadge className="left-6 top-0 size-12 animate-os-float" delay="0s">
            <WindowsMark className="size-6" />
          </FloatBadge>
          <FloatBadge className="left-0 top-24 size-14 animate-os-float" delay="-2.2s">
            <LinuxMark className="size-9" />
          </FloatBadge>
          <FloatBadge className="bottom-1 left-28 size-12 animate-os-float" delay="-4.1s">
            <AppleMark className="size-6 text-slate-900 dark:text-slate-100" />
          </FloatBadge>
          <FloatBadge className="right-2 top-0 size-10 animate-os-float" delay="-1.2s">
            <Terminal className="size-4 text-indigo-500" />
          </FloatBadge>
        </div>
      </div>
    </section>
  );
}
