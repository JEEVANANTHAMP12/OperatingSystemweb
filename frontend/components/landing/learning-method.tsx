import { ArrowRight, BookOpenText, GitBranch, ListChecks } from "lucide-react";
import { Link } from "react-router-dom";

import { SectionHeading } from "@/components/landing/section-heading";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: BookOpenText,
    title: "Learn the idea",
    description:
      "Build a foundation with focused lessons on processes, memory, files, and the kernel.",
  },
  {
    icon: GitBranch,
    title: "Trace the mechanism",
    description:
      "Follow how a real request moves through the system, from a program into the kernel and back.",
  },
  {
    icon: ListChecks,
    title: "Check your understanding",
    description:
      "Reinforce concepts with quiz, terminal, and code challenges, then track completed work in your account.",
  },
];

export function LearningMethod() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          title="Learn the idea. Follow the mechanism. Test your understanding."
          description="A practical study loop helps connect operating-system concepts to the behavior you can observe in real programs."
        />

        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li
              key={title}
              className="rounded-2xl border border-border/70 bg-card p-6"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/8 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-base font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            to="/register"
            className={cn(buttonVariants({ size: "default" }), "h-10 px-4")}
          >
            Start learning for free
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <a
            href="#curriculum"
            className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Explore the curriculum
          </a>
        </div>
      </div>
    </section>
  );
}
