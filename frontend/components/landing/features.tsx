import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Cloud,
  Cpu,
  FileCode2,
  Layers,
  Pause,
  Play,
  Sparkles,
  Terminal,
  Volume2,
} from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import { BlurFade } from "@/components/magicui/blur-fade";
import { BorderBeam } from "@/components/magicui/border-beam";
import { MagicCard } from "@/components/magicui/magic-card";
import { cn } from "@/lib/utils";

const TRACE_CITATIONS = [
  {
    id: 1,
    chip: "[1] PCB & PID",
    title: "Process Control Block",
    module: "Module 02 • Process Lifecycle",
    slug: "processes-and-threads",
    quote:
      "When fork() clones a process, the kernel allocates a fresh PID and Process Control Block while preserving open file descriptors.",
  },
  {
    id: 2,
    chip: "[2] Copy-on-Write",
    title: "Lazy Frame Sharing",
    module: "Module 07 • Virtual Memory",
    slug: "virtual-memory",
    quote:
      "Instead of duplicating megabytes of RAM immediately, page tables mark shared frames read-only and copy only on the first write fault.",
  },
  {
    id: 3,
    chip: "[3] execve() Reset",
    title: "Fresh Address Space",
    module: "Module 02 • Process Lifecycle",
    slug: "processes-and-threads",
    quote:
      "Calling execve() replaces text, data, and stack segments with the new ELF binary while keeping the same PID intact.",
  },
] as const;

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "System Calls & Dual Mode",
    meta: "4 interactive lessons • Hardware traps",
    status: "Completed",
    active: true,
  },
  {
    step: "02",
    title: "CPU Scheduling & Context Switch",
    meta: "4 interactive lessons • CFS & Round Robin",
    status: "In Progress",
    active: true,
  },
  {
    step: "03",
    title: "Paging, TLB & Demand Memory",
    meta: "5 interactive lessons • 4-level translation",
    status: "Up Next",
    active: false,
  },
] as const;

const WAVE_HEIGHTS = [
  0.35, 0.72, 0.5, 0.92, 0.64, 0.85, 0.42, 0.78, 0.95, 0.56, 0.88, 0.48, 0.74,
  0.62, 0.9, 0.44, 0.68, 0.52,
];

const PILLARS = [
  {
    title: "First-Principles Clarity",
    description:
      "Every module starts from real CPU and RAM constraints before introducing kernel abstractions, so nothing feels like magic.",
    icon: Cpu,
  },
  {
    title: "Interactive Checkpoints",
    description:
      "Verify every mental model with quick trace quizzes and concrete walkthrough scenarios directly inside each lesson.",
    icon: CheckCircle2,
  },
  {
    title: "Synced Across Devices",
    description:
      "Your finished lessons, notes, and streaks sync automatically to your learner account whenever you pick back up.",
    icon: Cloud,
  },
] as const;

function CitationChip({
  index,
  selected,
  onSelect,
}: {
  index: number;
  selected: number;
  onSelect: (idx: number) => void;
}) {
  const active = selected === index;
  return (
    <button
      type="button"
      onClick={() => onSelect(index)}
      aria-pressed={active}
      className={cn(
        "mx-0.5 inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold transition-colors",
        active
          ? "bg-[#2563eb] !text-white shadow-xs"
          : "bg-[#e8f0fe] text-[#1d4ed8] hover:bg-[#dbeafe] dark:bg-blue-500/20 dark:text-blue-300",
      )}
    >
      [{index + 1}]
    </button>
  );
}

export function Features() {
  const [selectedCitation, setSelectedCitation] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioSeconds, setAudioSeconds] = useState(42);

  useEffect(() => {
    if (!audioPlaying) return;
    const timer = window.setInterval(() => {
      setAudioSeconds((prev) => (prev >= 180 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [audioPlaying]);

  const activeCitation = TRACE_CITATIONS[selectedCitation];
  const mins = Math.floor(audioSeconds / 60);
  const secs = String(audioSeconds % 60).padStart(2, "0");

  return (
    <>
      {/* Video Showcase */}
      <section
        id="launch-video"
        className="mx-auto max-w-[1000px] px-4 py-10 sm:px-6 sm:py-14"
      >
        <BlurFade className="relative overflow-hidden rounded-[26px] border border-[var(--landing-border)] bg-[#0b111d] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)]">
          <BorderBeam duration={11} colorFrom="#3b82f6" colorTo="#38bdf8" />
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="size-2 rounded-full bg-blue-400" />
              Module 1.1 Walkthrough &mdash; What Is an Operating System?
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              HD Concept Preview
            </span>
          </div>
          <div className="aspect-video w-full bg-black">
            <video
              controls
              playsInline
              preload="none"
              poster="/videos/module-1.1-what-is-an-operating-system-poster.jpg"
              className="h-full w-full object-cover"
              src="/videos/module-1.1-what-is-an-operating-system.mp4"
            >
              <track
                kind="captions"
                src="/videos/module-1.1-what-is-an-operating-system.vtt"
                srcLang="en"
                label="English"
              />
              Your browser does not support embedded video playback.
            </video>
          </div>
        </BlurFade>
      </section>

      {/* Feature Showcase */}
      <section
        id="features"
        className="mx-auto max-w-[1200px] space-y-24 px-4 py-16 sm:space-y-32 sm:px-6 sm:py-24"
      >
        <div className="reveal">
          <SectionHeading
            eyebrow="How OS.learn Works"
            title="Built for deep thinking, structured for retention."
            description="Skip walls of dry textbook prose. Trace live state transitions, inspect citations, and verify your intuition step by step."
          />
        </div>

        {/* Row 1: Interactive Trace Citations */}
        <div className="reveal grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="rounded-[28px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-6 sm:p-8 lg:col-span-7">
            <div className="rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between text-xs text-[var(--landing-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--landing-ink)]">
                  <Terminal className="size-3.5 text-[var(--landing-blue)]" />
                  Process Creation Flow
                </span>
                <span className="rounded-full bg-[var(--landing-blue-soft)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--landing-blue-ink)]">
                  Click a chip
                </span>
              </div>

              <p className="mt-4 text-[15px] leading-relaxed text-[var(--landing-ink)]">
                When your shell launches a command, the kernel runs{" "}
                <code className="rounded bg-[var(--landing-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--landing-blue-ink)]">
                  fork()
                </code>{" "}
                <CitationChip
                  index={0}
                  selected={selectedCitation}
                  onSelect={setSelectedCitation}
                />{" "}
                sharing memory lazily{" "}
                <CitationChip
                  index={1}
                  selected={selectedCitation}
                  onSelect={setSelectedCitation}
                />{" "}
                before swapping in the binary via{" "}
                <code className="rounded bg-[var(--landing-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--landing-blue-ink)]">
                  execve()
                </code>{" "}
                <CitationChip
                  index={2}
                  selected={selectedCitation}
                  onSelect={setSelectedCitation}
                />
                .
              </p>

              {/* Chip Selector Strip */}
              <div className="mt-4 flex flex-wrap gap-2">
                {TRACE_CITATIONS.map((item, index) => {
                  const active = selectedCitation === index;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedCitation(index)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-[#1f1f1f] !text-white shadow-xs dark:bg-slate-100 dark:!text-slate-900"
                          : "bg-[#f2f6fc] text-[#5f6368] hover:text-[#1f1f1f] dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white",
                      )}
                    >
                      {item.chip}
                    </button>
                  );
                })}
              </div>

              {/* Grounded Verification Box */}
              <div className="mt-5 rounded-2xl border border-[#bfdbfe] bg-[var(--landing-surface-soft)] p-4 dark:border-blue-500/30">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--landing-blue-ink)]">
                    {activeCitation.title}
                  </span>
                  <span className="text-[var(--landing-muted)]">
                    {activeCitation.module}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--landing-ink)]">
                  {activeCitation.quote}
                </p>
                <Link
                  to={`/learn/${activeCitation.slug}`}
                  className="mt-3 inline-flex items-center text-xs font-medium text-[var(--landing-blue-ink)] hover:underline"
                >
                  Open this lesson &rarr;
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--landing-blue-soft)] px-3 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase">
              <Sparkles className="size-3" />
              Concept Grounding
            </span>
            <h3 className="landing-display mt-4 text-3xl font-medium tracking-[-0.025em] text-[var(--landing-ink)] sm:text-[34px] sm:leading-[1.16]">
              Every abstraction linked straight back to hardware state.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--landing-muted)]">
              Never wonder what a kernel API actually modifies in RAM or CPU
              registers. Inspect inline breakdowns for every step of a process,
              scheduler tick, or page walk.
            </p>
          </div>
        </div>

        {/* Row 2: Curriculum Pipeline */}
        <div className="reveal grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="order-2 lg:order-1 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--landing-blue-soft)] px-3 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase">
              <Layers className="size-3" />
              Guided Sequence
            </span>
            <h3 className="landing-display mt-4 text-3xl font-medium tracking-[-0.025em] text-[var(--landing-ink)] sm:text-[34px] sm:leading-[1.16]">
              A 10-module path that builds like a real kernel.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--landing-muted)]">
              Start at bare metal boot and dual-mode traps, climb through CPU
              scheduling and virtual memory, and finish with file systems and
              sockets.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Structured Modules", "Code Snippets", "Saved Progress"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--landing-ink)]"
                  >
                    {tag}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="order-1 rounded-[28px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-6 sm:p-8 lg:order-2 lg:col-span-7">
            <div className="rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between border-b border-[var(--landing-border)] pb-3.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--landing-ink)]">
                  <FileCode2 className="size-4 text-[var(--landing-blue)]" />
                  Synced Learner Pipeline
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Live State
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {PIPELINE_STEPS.map((row) => (
                  <div
                    key={row.step}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--landing-card)] font-mono text-xs font-semibold text-[var(--landing-blue-ink)] shadow-xs">
                        {row.step}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[var(--landing-ink)]">
                          {row.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--landing-muted)]">
                          {row.meta}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium",
                        row.active
                          ? "bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)]"
                          : "bg-[var(--landing-card)] text-[var(--landing-muted)]",
                      )}
                    >
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Interactive Concept Walkthrough Studio */}
        <div className="reveal grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="rounded-[28px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-6 sm:p-8 lg:col-span-7">
            <div className="rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)]">
                    <Volume2 className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--landing-ink)]">
                      Guided Concept Recap
                    </p>
                    <p className="text-xs text-[var(--landing-muted)]">
                      TLB Shootdowns &amp; Page Fault Cost
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[var(--landing-muted)]">
                  {mins}:{secs} / 3:00
                </span>
              </div>

              {/* Equalizer & Controls */}
              <div className="mt-5 flex items-center gap-4 rounded-2xl border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => setAudioPlaying((prev) => !prev)}
                  aria-label={audioPlaying ? "Pause walkthrough" : "Play walkthrough"}
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white shadow-sm transition-transform hover:scale-105"
                >
                  {audioPlaying ? (
                    <Pause className="size-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 size-4 fill-current" />
                  )}
                </button>

                <div className="flex h-10 flex-1 items-center justify-between gap-1">
                  {WAVE_HEIGHTS.map((height, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "wave-bar w-1.5 rounded-full bg-[#3b82f6]/80",
                        !audioPlaying && "wave-bar-paused",
                      )}
                      style={{
                        height: `${Math.round(height * 34)}px`,
                        animationDelay: `${idx * 0.08}s`,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-4 grid gap-2 text-xs text-[var(--landing-muted)] sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--landing-surface-soft)] px-3 py-2">
                  <strong className="text-[var(--landing-ink)]">Why TLB matters:</strong>{" "}
                  Turns 4 memory hops into 1 cycle.
                </div>
                <div className="rounded-xl bg-[var(--landing-surface-soft)] px-3 py-2">
                  <strong className="text-[var(--landing-ink)]">When CR3 changes:</strong>{" "}
                  PCID avoids flushing hot entries.
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--landing-blue-soft)] px-3 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase">
              Active Recall
            </span>
            <h3 className="landing-display mt-4 text-3xl font-medium tracking-[-0.025em] text-[var(--landing-ink)] sm:text-[34px] sm:leading-[1.16]">
              Focused bite-sized lessons designed for flow state.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--landing-muted)]">
              Read clean explanations, test yourself on edge cases like priority
              inversion or thrashing, and mark each checkpoint complete as you
              go.
            </p>
          </div>
        </div>

        {/* 3-Column Pillar Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <BlurFade key={pillar.title} delay={idx * 0.08}>
                <MagicCard className="h-full rounded-[28px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-7 transition-transform duration-200 hover:-translate-y-0.5 sm:p-8">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-[var(--landing-card)] text-[var(--landing-blue)] shadow-sm">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="landing-display mt-6 text-xl font-medium tracking-[-0.02em] text-[var(--landing-ink)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--landing-muted)]">
                    {pillar.description}
                  </p>
                </MagicCard>
              </BlurFade>
            );
          })}
        </div>
      </section>
    </>
  );
}
