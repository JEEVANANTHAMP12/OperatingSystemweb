import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  HardDrive,
  Layers,
  Lock,
  Pause,
  Play,
  ThumbsUp,
} from "lucide-react";

import { AnimatedShinyText } from "@/components/magicui/animated-shiny-text";
import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const HERO_PHRASES = [
  {
    top: "Turn Complex Kernels",
    bottom: "into Visual Intuition",
  },
  {
    top: "Master Operating Systems",
    bottom: "from First Principles",
  },
  {
    top: "Trace Every System Call",
    bottom: "with Live Checkpoints",
  },
] as const;

const STUDIO_SCENES = [
  {
    id: "syscall",
    label: "System Call",
    badge: "Module 01 • Trap & Privilege",
    title: "User Mode -> Kernel Mode Transition",
    metric: "Ring 3 -> Ring 0",
    rows: [
      { key: "INT 0x80 / SYSCALL", detail: "CPU saves user RIP, RSP, RFLAGS" },
      { key: "Vector Table", detail: "Kernel jumps to sys_read() handler" },
      { key: "SYSRET", detail: "Restores registers & drops privilege" },
    ],
    icon: Cpu,
  },
  {
    id: "scheduler",
    label: "CPU Scheduler",
    badge: "Module 03 • Time Sharing",
    title: "Completely Fair Scheduler (CFS)",
    metric: "4 Core vruntime",
    rows: [
      { key: "Red-Black Tree", detail: "Picks leftmost task with lowest vruntime" },
      { key: "Context Switch", detail: "Swaps kernel stack & CR3 page root" },
      { key: "Timer Interrupt", detail: "Preempts CPU-bound loop after slice" },
    ],
    icon: Layers,
  },
  {
    id: "paging",
    label: "Virtual Memory",
    badge: "Module 07 • Page Tables",
    title: "4-Level Address Translation & TLB",
    metric: "4 KB Pages",
    rows: [
      { key: "TLB Lookup", detail: "99% hits resolve in a single CPU cycle" },
      { key: "CR3 -> PML4 -> PT", detail: "Walks hardware tree on TLB miss" },
      { key: "Page Fault (#PF)", detail: "Kernel demand-loads frame from swap" },
    ],
    icon: HardDrive,
  },
  {
    id: "concurrency",
    label: "Concurrency",
    badge: "Module 04 • Locks & Atomics",
    title: "Mutex Contention & Futex Wakeup",
    metric: "Zero Data Races",
    rows: [
      { key: "CMPXCHG", detail: "Atomic test-and-set avoids torn writes" },
      { key: "Wait Queue", detail: "Blocked threads sleep without spinning" },
      { key: "Deadlock Check", detail: "Strict lock ordering prevents cycles" },
    ],
    icon: Lock,
  },
] as const;

export function Hero() {
  const { user, isAdmin } = useAuth();
  const isAuthenticated = Boolean(user);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [hasCycled, setHasCycled] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const phraseTimer = window.setInterval(() => {
      setHasCycled(true);
      setPhraseIndex((prev) => (prev + 1) % HERO_PHRASES.length);
    }, 4400);
    return () => window.clearInterval(phraseTimer);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const sceneTimer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % STUDIO_SCENES.length);
    }, 3800);
    return () => window.clearInterval(sceneTimer);
  }, [isPlaying]);

  const activePhrase = HERO_PHRASES[phraseIndex];
  const activeScene = STUDIO_SCENES[sceneIndex];
  const SceneIcon = activeScene.icon;
  const primaryHref = isAuthenticated
    ? isAdmin
      ? "/admin"
      : "/dashboard"
    : "/register";

  return (
    <section id="overview" className="px-3 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-[1380px] overflow-hidden rounded-[32px] border border-[var(--landing-border)] bg-gradient-to-b from-[#f2f6fc] via-[#eff4fc] to-[#eaf1fb] px-4 pb-14 pt-12 shadow-xs dark:from-[#0f172a] dark:via-[#111c33] dark:to-[#13203b] sm:px-10 sm:pt-16">
        {/* Soft atmospheric blue glow + Magic DotPattern */}
        <DotPattern
          spacing={24}
          className="opacity-70 [mask-image:radial-gradient(650px_circle_at_center,white,transparent_85%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-blue-300/30 blur-[110px] dark:bg-blue-500/15"
        />

        {/* Hero Copy */}
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)]/90 px-4 py-1.5 text-xs font-medium text-[var(--landing-ink)] shadow-xs backdrop-blur-sm">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <AnimatedShinyText>
              10 Modules &bull; 39 Lessons &bull; Free Interactive Course
            </AnimatedShinyText>
          </div>

          <h1 className="landing-display mt-7 text-balance text-[36px] font-medium leading-[1.08] tracking-[-0.03em] text-[var(--landing-ink)] sm:text-[56px] lg:text-[64px]">
            <span
              key={`top-${phraseIndex}`}
              className={cn("block", hasCycled && "cycle-text")}
            >
              {activePhrase.top}
            </span>
            <span
              key={`bottom-${phraseIndex}`}
              className={cn(
                "block bg-gradient-to-r from-[#3b82f6] to-[#2563eb] bg-clip-text text-transparent dark:from-[#60a5fa] dark:to-[#3b82f6]",
                hasCycled && "cycle-text",
              )}
            >
              {activePhrase.bottom}
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[var(--landing-muted)] sm:text-[17px]">
            Understand how an operating system boots, schedules CPU time, isolates
            virtual memory, and persists files &mdash; with visual walkthroughs
            and synced progress.
          </p>

          {/* Dual Pill CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={primaryHref}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--landing-btn-bg)] px-6 text-[14px] font-medium text-[var(--landing-btn-fg)] shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <span>
                {isAuthenticated ? "Continue Learning" : "Start Learning Free"}
              </span>
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#curriculum"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)]/95 px-6 text-[14px] font-medium text-[var(--landing-ink)] shadow-xs transition-colors hover:bg-[var(--landing-surface)]"
            >
              <BookOpen className="size-4 text-[var(--landing-blue)]" />
              <span>Explore Curriculum</span>
            </a>
          </div>
        </div>

        {/* Interactive Tilted Studio Showcase + Depth Cards */}
        <div className="relative z-10 mx-auto mt-14 max-w-[920px] pt-2">
          {/* Left floating depth card */}
          <div
            aria-hidden="true"
            className="depth-card-left pointer-events-none absolute -left-8 top-14 hidden w-64 rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)]/75 p-4 opacity-60 shadow-lg blur-[1.5px] lg:block"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--landing-muted)]">
              <span className="size-2 rounded-full bg-blue-500" />
              <span>Page Table Walk</span>
            </div>
            <div className="mt-3 space-y-2">
              <div className="h-2.5 w-3/4 rounded-full bg-[var(--landing-surface)]" />
              <div className="h-2.5 w-1/2 rounded-full bg-[var(--landing-blue-soft)]" />
              <div className="h-8 rounded-xl bg-[var(--landing-surface-soft)]" />
            </div>
          </div>

          {/* Right floating depth card */}
          <div
            aria-hidden="true"
            className="depth-card-right pointer-events-none absolute -right-8 top-10 hidden w-64 rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)]/75 p-4 opacity-60 shadow-lg blur-[1.5px] lg:block"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[var(--landing-muted)]">
              <span>Kernel Trace</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                Verified
              </span>
            </div>
            <div className="mt-3 space-y-2">
              <div className="h-2.5 w-5/6 rounded-full bg-[var(--landing-surface)]" />
              <div className="h-2.5 w-2/3 rounded-full bg-[var(--landing-surface)]" />
              <div className="h-8 rounded-xl bg-[var(--landing-blue-soft)]" />
            </div>
          </div>

          {/* Main Tilted Preview Card */}
          <div className="hero-tilted-card relative mx-auto max-w-[560px] overflow-hidden rounded-[26px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.2)] sm:p-6">
            <BorderBeam duration={9} colorFrom="#3b82f6" colorTo="#60a5fa" />
            {/* Window Top Bar */}
            <div className="flex items-center justify-between border-b border-[var(--landing-border)] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                  <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                  <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                </div>
                <span className="ml-2 rounded-full bg-[var(--landing-blue-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--landing-blue-ink)]">
                  {activeScene.badge}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--landing-muted)]">
                <span className="hidden rounded-full bg-[var(--landing-surface)] px-2.5 py-0.5 font-mono text-[11px] sm:inline-block">
                  {activeScene.metric}
                </span>
                <ThumbsUp className="size-3.5" />
              </div>
            </div>

            {/* Interactive Play Core + Active Scene */}
            <div className="mt-5 flex flex-col items-center text-center">
              <div className="relative flex items-center justify-center">
                {isPlaying && (
                  <span
                    aria-hidden="true"
                    className="play-halo absolute size-16 rounded-full bg-[#3b82f6]/35"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  aria-label={isPlaying ? "Pause scene cycle" : "Play scene cycle"}
                  className="relative z-10 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] text-white shadow-lg transition-transform hover:scale-105"
                >
                  {isPlaying ? (
                    <Pause className="size-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 size-5 fill-current" />
                  )}
                </button>
              </div>

              <div className="mt-4 flex items-center gap-2 text-[15px] font-semibold text-[var(--landing-ink)] sm:text-[17px]">
                <SceneIcon className="size-4 text-[var(--landing-blue)]" />
                <span>{activeScene.title}</span>
              </div>

              {/* Scene execution rows */}
              <div className="mt-4 grid w-full gap-2 text-left">
                {activeScene.rows.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] px-3.5 py-2.5"
                  >
                    <span className="font-mono text-[11px] font-semibold text-[var(--landing-blue-ink)] sm:text-xs">
                      {row.key}
                    </span>
                    <span className="text-right text-xs text-[var(--landing-muted)]">
                      {row.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scene Switcher Pills */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {STUDIO_SCENES.map((scene, idx) => {
              const selected = idx === sceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setSceneIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                    selected
                      ? "bg-[var(--landing-btn-bg)] text-[var(--landing-btn-fg)] shadow-sm"
                      : "border border-[var(--landing-border)] bg-[var(--landing-card)]/85 text-[var(--landing-muted)] hover:text-[var(--landing-ink)]",
                  )}
                >
                  <span>Scene {idx + 1}:</span>
                  <span>{scene.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
