import {
  Binary,
  FolderTree,
  GitBranch,
  Network,
  ShieldCheck,
  Waypoints,
} from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import { cn } from "@/lib/utils";

const topics = [
  {
    icon: Waypoints,
    number: "01",
    title: "Processes",
    description: "How a program becomes a running process—and shares a CPU.",
    className: "md:col-span-2",
    visual: (
      <div className="mt-7 flex items-center gap-2 overflow-hidden font-mono text-[10px] text-muted-foreground sm:gap-3">
        {["ready", "running", "waiting"].map((state, index) => (
          <div key={state} className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className={cn(
                "rounded-lg border border-border bg-background px-2.5 py-2",
                index === 1 && "border-primary/30 bg-primary/10 text-primary",
              )}
            >
              {state}
            </span>
            {index < 2 ? <span className="h-px flex-1 bg-border" /> : null}
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: Binary,
    number: "02",
    title: "Memory",
    description: "Follow virtual addresses from a process to physical RAM.",
    className: "",
    visual: (
      <div className="mt-7 flex items-end gap-1.5" aria-hidden="true">
        {[30, 52, 40, 68, 46, 82, 58, 72, 42, 62, 34, 50].map((height, index) => (
          <span
            key={`${height}-${index}`}
            className={cn(
              "w-full rounded-sm bg-primary/15",
              index % 4 === 2 && "bg-primary/70",
            )}
            style={{ height }}
          />
        ))}
      </div>
    ),
  },
  {
    icon: GitBranch,
    number: "03",
    title: "Concurrency",
    description: "Make sense of locks, race conditions, and deadlocks.",
    className: "",
    visual: (
      <div className="mt-7 flex items-center gap-2 font-mono text-[10px] text-primary">
        <span className="rounded-md bg-primary/10 px-2.5 py-2">lock()</span>
        <span className="h-px flex-1 bg-primary/25" />
        <span className="rounded-md border border-border bg-background px-2.5 py-2 text-muted-foreground">
          critical section
        </span>
      </div>
    ),
  },
  {
    icon: FolderTree,
    number: "04",
    title: "File systems",
    description: "See how files, directories, and storage fit together.",
    className: "md:col-span-2",
    visual: (
      <div className="mt-7 flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted-foreground">
        {["/", "home", "you", "notes.txt"].map((item, index) => (
          <span key={item} className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-md border border-border bg-background px-2.5 py-2",
                index === 3 && "border-primary/25 text-primary",
              )}
            >
              {item}
            </span>
            {index < 3 ? <span aria-hidden="true">/</span> : null}
          </span>
        ))}
      </div>
    ),
  },
  {
    icon: Network,
    number: "05",
    title: "Networking",
    description: "Understand the journey between send() and the wire.",
    className: "",
    visual: (
      <div className="mt-7 flex items-center justify-between text-primary" aria-hidden="true">
        {[0, 1, 2, 3].map((node) => (
          <span key={node} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-primary/50 bg-primary/15" />
            {node < 3 ? <span className="h-px w-4 bg-primary/30 sm:w-7" /> : null}
          </span>
        ))}
      </div>
    ),
  },
  {
    icon: ShieldCheck,
    number: "06",
    title: "Protection",
    description: "Explore the boundaries that keep systems isolated.",
    className: "",
    visual: (
      <div className="mt-7 flex items-center gap-2">
        <span className="h-8 flex-1 rounded-lg border border-dashed border-border" />
        <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
          <ShieldCheck className="size-4" />
        </span>
        <span className="h-8 flex-1 rounded-lg border border-dashed border-border" />
      </div>
    ),
  },
];

export function Features() {
  return (
    <section id="features" className="border-b border-border/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="mb-10 flex items-end justify-between gap-6 sm:mb-14">
          <SectionHeading
            title="Big ideas, made understandable."
            description="A practical tour of the systems that make every app possible."
          />
          <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:block">
            6 CORE AREAS
          </span>
        </div>

        <div className="grid auto-rows-fr gap-3 md:grid-cols-3">
          {topics.map(({ icon: Icon, number, title, description, className, visual }) => (
            <article
              key={number}
              className={cn(
                "group relative flex min-h-56 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:p-6",
                className,
              )}
            >
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
                <span className="font-mono text-[10px] tracking-wide text-muted-foreground/70">
                  {number}
                </span>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-semibold tracking-tight">{title}</h3>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
              <div className="mt-auto">{visual}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
