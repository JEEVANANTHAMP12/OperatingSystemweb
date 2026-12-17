import { ArrowRight, BookOpenText, GitBranch, ListChecks } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: BookOpenText,
    title: "Learn the idea",
    description: "Start with clear, focused lessons that make the fundamentals stick.",
  },
  {
    icon: GitBranch,
    title: "Trace the mechanism",
    description: "Follow a real request as it moves through the system, layer by layer.",
  },
  {
    icon: ListChecks,
    title: "Make it yours",
    description: "Try a challenge, check your understanding, and keep your progress.",
  },
];

export function LearningMethod() {
  return (
    <section className="border-b border-border/60">
      <div className="landing-parallax relative isolate overflow-hidden border-y border-border/60">
        <div className="landing-parallax__backdrop absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto grid min-h-[25rem] w-full max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary-foreground/65">
              Zoom out. See the whole system.
            </p>
            <h2 className="mt-4 text-balance text-4xl font-medium leading-[1.05] tracking-[-0.045em] text-primary-foreground sm:text-5xl">
              The best way to learn a system is to follow what it does.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-primary-foreground/70 sm:text-base">
              No memorizing disconnected definitions. Connect the concepts to the
              work happening inside your computer, one step at a time.
            </p>
          </div>
          <div className="relative mx-auto grid size-56 place-items-center sm:size-64" aria-hidden="true">
            <div className="absolute inset-3 rounded-full border border-primary-foreground/15" />
            <div className="absolute inset-9 rounded-full border border-primary-foreground/20" />
            <div className="absolute inset-[4.25rem] rounded-full border border-primary-foreground/25" />
            <div className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground shadow-[0_0_30px_color-mix(in_oklch,var(--primary-foreground)_60%,transparent)]" />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-[9px] uppercase tracking-widest text-primary-foreground/55">
              process
            </span>
            <span className="absolute right-0 top-[22%] font-mono text-[9px] uppercase tracking-widest text-primary-foreground/55">
              memory
            </span>
            <span className="absolute bottom-4 right-5 font-mono text-[9px] uppercase tracking-widest text-primary-foreground/55">
              kernel
            </span>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[4.75rem] font-mono text-[9px] uppercase tracking-widest text-primary-foreground/55">
              I/O
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-9 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              A simple learning loop
            </p>
            <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              Learn by understanding, not memorizing.
            </h2>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Start for free <ArrowRight className="size-4" />
          </Link>
        </div>

        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li
              key={title}
              className="rounded-2xl border border-border/80 bg-card/60 p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  STEP 0{index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-sm font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
        <Link
          to="/register"
          className={cn(buttonVariants({ size: "default" }), "mt-7 h-10 rounded-full px-5")}
        >
          Start learning for free
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
