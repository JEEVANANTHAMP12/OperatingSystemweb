import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { animate } from "framer-motion";
import { ArrowRight, Check, Sparkles, Terminal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const proofPoints = [
  "Code-first explanations",
  "Updated for modern kernels",
];

const stats = [
  { value: 10, suffix: "", label: "core modules" },
  { value: 39, suffix: "", label: "deep-dive lessons" },
  { value: 100, suffix: "%", label: "free forever" },
  { value: 0, suffix: "", label: "paywalls or ads" },
];

function AnimatedStatValue({ value, suffix }: { value: number; suffix: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value]);

  return (
    <>
      {display}
      {suffix}
    </>
  );
}

function TerminalWindow() {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-sky-500/20 via-violet-500/20 to-emerald-500/20 blur-3xl" />
      <div className="relative rounded-2xl border border-border/80 bg-background/90 p-1 shadow-2xl backdrop-blur">
        <div className="rounded-[0.85rem] bg-zinc-950 text-zinc-100">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <span className="size-2.5 rounded-full bg-red-400/90" />
            <span className="size-2.5 rounded-full bg-amber-400/90" />
            <span className="size-2.5 rounded-full bg-emerald-400/90" />
            <span className="ml-3 flex items-center gap-2 font-mono text-[11px] text-zinc-400">
              <Terminal className="size-3" />
              os-learn — bash
            </span>
          </div>
          <div className="space-y-2.5 p-5 font-mono text-[12.5px] leading-relaxed sm:text-[13px]">
            <p>
              <span className="text-emerald-400">$</span>{" "}
              <span className="text-zinc-300">./start --free</span>
            </p>
            <p className="text-zinc-500">booting learning environment...</p>
            <p>
              <span className="text-sky-400">✓</span> 10 modules · 39 lessons loaded
            </p>
            <p>
              <span className="text-sky-400">✓</span> lesson content mounted
            </p>
            <p>
              <span className="text-sky-400">✓</span> progress tracking ready
            </p>
            <div className="pt-2 text-zinc-400">
              <p>
                <span className="text-violet-400">→</span> process scheduling{" "}
                <span className="text-zinc-600">................</span>{" "}
                <span className="text-emerald-400">[ok]</span>
              </p>
              <p>
                <span className="text-violet-400">→</span> virtual memory{" "}
                <span className="text-zinc-600">...................</span>{" "}
                <span className="text-emerald-400">[ok]</span>
              </p>
              <p>
                <span className="text-violet-400">→</span> file systems{" "}
                <span className="text-zinc-600">.....................</span>{" "}
                <span className="text-emerald-400">[ok]</span>
              </p>
            </div>
            <p className="pt-2">
              <span className="text-emerald-400">$</span>{" "}
              <span className="inline-block h-3.5 w-2 animate-pulse bg-zinc-300 align-middle" />
            </p>
          </div>
        </div>
      </div>

      <div className="animate-os-float absolute -bottom-5 -left-4 hidden rounded-xl border border-border bg-background/95 px-3 py-2 shadow-lg sm:block">
        <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          Current module
        </p>
        <p className="text-xs font-semibold">Processes &amp; Scheduling</p>
      </div>
    </div>
  );
}

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative flex min-h-[calc(100dvh-4rem)] items-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_72%)]" />
      <div className="pointer-events-none absolute -top-32 left-1/2 size-[38rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl dark:bg-sky-500/15" />
      <div className="pointer-events-none absolute -right-32 top-24 size-96 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15" />

      <div className="relative mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div className="animate-os-fade-up">
            <Badge
              variant="outline"
              className="gap-1.5 border-sky-500/30 bg-sky-500/5 px-2.5 py-1 text-[11px] text-sky-700 dark:text-sky-300"
            >
              <Sparkles className="size-3" />
              Open curriculum · 100% free
            </Badge>

            <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Learn Operating Systems{" "}
              <span className="bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                From First Principles
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Go from “what is a kernel?” to reasoning about schedulers, page tables,
              file systems, and concurrency. Clear explanations, real code, and zero
              cost.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/learn"
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
              >
                Start learning
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={user ? "/dashboard" : "/register"}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 px-5 text-sm",
                )}
              >
                {user ? "Go to dashboard" : "Create free account"}
              </Link>
            </div>

            <ul className="mt-8 flex flex-col gap-2.5 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
              {proofPoints.map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <Check className="size-4 text-emerald-500" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <TerminalWindow />
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border/70 bg-border/70 sm:grid-cols-4 lg:mt-20">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="bg-background/90 px-5 py-6 text-center transition-colors hover:bg-muted/40"
            >
              <dt className="text-2xl font-semibold tracking-tight sm:text-3xl">
                <AnimatedStatValue value={stat.value} suffix={stat.suffix} />
              </dt>
              <dd className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {stat.label}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
