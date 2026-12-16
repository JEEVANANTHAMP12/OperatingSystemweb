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
  },
  {
    icon: Binary,
    title: "Memory & paging",
    description:
      "Virtual addresses, page tables, the TLB, and the page-fault path explained step by step.",
  },
  {
    icon: FolderTree,
    title: "File systems",
    description:
      "Inodes, directories, journals, and the durability trade-offs hiding behind every write.",
  },
  {
    icon: GitBranch,
    title: "Concurrency",
    description:
      "Locks, semaphores, condition variables, and how deadlocks really happen.",
  },
  {
    icon: Network,
    title: "Networking",
    description:
      "Sockets, packet flow, and what happens between send() and the network card.",
  },
  {
    icon: ShieldCheck,
    title: "Security & isolation",
    description:
      "Namespaces, cgroups, capabilities, and the boundaries behind containers.",
  },
];

export function Features() {
  return (
    <section id="features" className="border-b border-border/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          title="Understand the systems behind everyday code"
          description="Explore the foundations that shape how programs run: scheduling, memory, files, concurrency, networking, and isolation."
        />

        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border/70 bg-border/70 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="group relative bg-background p-6 transition-colors duration-150 hover:bg-muted/30 motion-reduce:transition-none"
            >
              <div className="flex items-start justify-between gap-4">
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-lg border border-primary/10 bg-primary/5 text-primary transition-colors duration-150 group-hover:bg-primary/10 motion-reduce:transition-none",
                  )}
                >
                  <feature.icon className="size-5" />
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
