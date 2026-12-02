import {
  Binary,
  FolderTree,
  GitBranch,
  Network,
  ShieldCheck,
  Waypoints,
} from "lucide-react";

const features = [
  {
    icon: Waypoints,
    title: "Processes & scheduling",
    description:
      "Context switches, run queues, and how the kernel decides who gets the CPU next.",
    accent: "text-sky-500",
  },
  {
    icon: Binary,
    title: "Memory & paging",
    description:
      "Virtual addresses, page tables, the TLB, and the page-fault path explained step by step.",
    accent: "text-violet-500",
  },
  {
    icon: FolderTree,
    title: "File systems",
    description:
      "Inodes, directories, journals, and the durability trade-offs hiding behind every write.",
    accent: "text-emerald-500",
  },
  {
    icon: GitBranch,
    title: "Concurrency",
    description:
      "Locks, semaphores, condition variables, and how deadlocks really happen.",
    accent: "text-amber-500",
  },
  {
    icon: Network,
    title: "Networking",
    description:
      "Sockets, packet flow, and what happens between send() and the network card.",
    accent: "text-rose-500",
  },
  {
    icon: ShieldCheck,
    title: "Security & isolation",
    description:
      "Namespaces, cgroups, capabilities, and the boundaries behind containers.",
    accent: "text-cyan-500",
  },
];

export function Features() {
  return (
    <section id="features" className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-600 dark:text-sky-400">
            What you will learn
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            The whole machine, not just the buzzwords
          </h2>
          <p className="mt-4 text-muted-foreground">
            Every lesson connects the abstraction to the mechanism underneath it, so
            the ideas stick when you meet them in real systems.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-border/70 bg-background p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20"
            >
              <div className="flex size-10 items-center justify-center rounded-xl border border-border/70 bg-muted/50 transition-transform duration-200 group-hover:scale-105">
                <feature.icon className={`size-5 ${feature.accent}`} />
              </div>
              <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
