import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { animate, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Terminal } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const proofPoints = ["Code-first explanations", "No paywalls, ever"];

const stats = [
  { value: 10, suffix: "", label: "core modules" },
  { value: 39, suffix: "", label: "deep-dive lessons" },
  { value: 100, suffix: "%", label: "free forever" },
  { value: 0, suffix: "", label: "paywalls or ads" },
];

function AnimatedStatValue({ value, suffix }: { value: number; suffix: string }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }

    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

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
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-sky-500/15 via-violet-500/10 to-emerald-500/15 blur-3xl" />
      <div className="relative rounded-2xl border border-border/80 bg-background/80 p-1 shadow-2xl shadow-black/5 backdrop-blur dark:shadow-black/40">
        <div className="overflow-hidden rounded-[0.8rem] bg-zinc-950 text-zinc-100 ring-1 ring-white/10">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <span className="size-2.5 rounded-full bg-red-400/90" />
            <span className="size-2.5 rounded-full bg-amber-400/90" />
            <span className="size-2.5 rounded-full bg-emerald-400/90" />
            <span className="ml-3 flex items-center gap-2 font-mono text-[11px] text-zinc-400">
              <Terminal className="size-3" />
              os.learn — zsh
            </span>
            <span className="ml-auto hidden font-mono text-[10px] text-zinc-600 sm:inline">
              80×24
            </span>
          </div>

          <div className="space-y-1.5 p-5 font-mono text-[12px] leading-relaxed sm:text-[12.5px]">
            <p>
              <span className="text-emerald-400">➜</span>{" "}
              <span className="text-sky-400">~</span>{" "}
              <span className="text-zinc-300">cat os-learn.conf</span>
            </p>
            <p className="text-zinc-500">
              modules <span className="text-zinc-600">=</span>{" "}
              <span className="text-zinc-200">10</span>
            </p>
            <p className="text-zinc-500">
              lessons <span className="text-zinc-600">=</span>{" "}
              <span className="text-zinc-200">39</span>
            </p>
            <p className="text-zinc-500">
              price <span className="text-zinc-600">=</span>{" "}
              <span className="text-emerald-400">$0</span>
            </p>

            <p className="pt-3">
              <span className="text-emerald-400">➜</span>{" "}
              <span className="text-sky-400">~</span>{" "}
              <span className="text-zinc-300">./learn --start</span>
            </p>
            <p className="text-zinc-400">
              <span className="text-zinc-600">[</span>{" "}
              <span className="text-emerald-400">ok</span>{" "}
              <span className="text-zinc-600">]</span> curriculum mounted
            </p>
            <p className="text-zinc-400">
              <span className="text-zinc-600">[</span>{" "}
              <span className="text-emerald-400">ok</span>{" "}
              <span className="text-zinc-600">]</span> progress tracking ready
            </p>
            <p className="text-zinc-400">
              <span className="text-zinc-600">[</span>{" "}
              <span className="text-emerald-400">ok</span>{" "}
              <span className="text-zinc-600">]</span> no paywall detected
            </p>

            <p className="pt-3">
              <span className="text-emerald-400">➜</span>{" "}
              <span className="text-sky-400">~</span>{" "}
              <span className="inline-block h-3.5 w-2 animate-pulse bg-zinc-300 align-middle motion-reduce:animate-none" />
            </p>
          </div>
        </div>
      </div>

      <div className="animate-os-float absolute -bottom-5 -left-4 hidden rounded-xl border border-border bg-background/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:block">
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          Now exploring
        </p>
        <p className="mt-0.5 text-xs font-semibold">Processes &amp; Scheduling</p>
        <div className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/3 rounded-full bg-sky-500" />
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_12%,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl dark:bg-sky-500/15" />
      <div className="pointer-events-none absolute -right-40 top-32 size-[28rem] rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/10" />

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="animate-os-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-3 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              Open curriculum · 100% free
            </span>

            <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
              Operating systems,{" "}
              <span className="bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                from first principles.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Go from “what is a kernel?” to reasoning about schedulers, page tables,
              file systems, and concurrency. Clear explanations, real code, and
              nothing behind a paywall.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={user ? "/learn" : "/register"}
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
              >
                Start learning
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/curriculum"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 px-5 text-sm",
                )}
              >
                Browse curriculum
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

        <dl className="grid grid-cols-2 gap-y-8 border-t border-border/60 py-8 sm:grid-cols-4 lg:py-10">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="px-4 first:pl-0 sm:border-l sm:border-border/60 sm:first:border-l-0 sm:first:pl-0"
            >
              <dt className="font-mono text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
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
