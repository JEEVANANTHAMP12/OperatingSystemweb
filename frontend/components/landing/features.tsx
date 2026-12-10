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

const features = [
  {
    icon: Waypoints,
    title: "Processes & scheduling",
    description:
      "Context switches, run queues, and how the kernel decides who gets the CPU next.",
    tint: "bg-sky-500/10",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    icon: Binary,
    title: "Memory & paging",
    description:
      "Virtual addresses, page tables, the TLB, and the page-fault path explained step by step.",
    tint: "bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
  },
  {
    icon: FolderTree,
    title: "File systems",
    description:
      "Inodes, directories, journals, and the durability trade-offs hiding behind every write.",
    tint: "bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: GitBranch,
    title: "Concurrency",
    description:
      "Locks, semaphores, condition variables, and how deadlocks really happen.",
    tint: "bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    icon: Network,
    title: "Networking",
    description:
      "Sockets, packet flow, and what happens between send() and the network card.",
    tint: "bg-rose-500/10",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  {
    icon: ShieldCheck,
    title: "Security & isolation",
    description:
      "Namespaces, cgroups, capabilities, and the boundaries behind containers.",
    tint: "bg-cyan-500/10",
    iconColor: "text-cyan-600 dark:text-cyan-400",
  },
];

export function Features() {
  return (
    <section id="features" className="border-b border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="what you'll learn"
          title="The whole machine, not just the buzzwords"
          description="Every lesson connects the abstraction to the mechanism underneath it, so the ideas stick when you meet them in real systems."
        />

        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border/70 bg-border/70 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="group relative bg-background p-6 transition-colors duration-200 hover:bg-muted/30"
            >
              <div className="flex items-start justify-between gap-4">
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-xl border border-border/60 transition-transform duration-200 ease-out group-hover:-translate-y-0.5",
                    feature.tint,
                  )}
                >
                  <feature.icon className={cn("size-5", feature.iconColor)} />
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-5 text-sm font-semibold tracking-tight">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
