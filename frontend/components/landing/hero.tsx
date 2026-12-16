import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  Check,
  CircleDot,
  FileCode2,
  HardDrive,
  LockKeyhole,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button-variants";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const requestSteps = [
  {
    icon: FileCode2,
    title: "A program asks to read a file",
    code: "read(fd, buffer, size)",
    detail: "The request starts in user space.",
  },
  {
    icon: ArrowDown,
    title: "The CPU crosses the system-call boundary",
    code: "user mode  ->  kernel mode",
    detail: "The processor transfers control to the kernel.",
  },
  {
    icon: LockKeyhole,
    title: "The kernel checks access and finds the data",
    code: "file descriptor  ->  page cache",
    detail: "If needed, the storage device supplies the missing block.",
  },
  {
    icon: HardDrive,
    title: "The bytes return to the program",
    code: "kernel  ->  user buffer",
    detail: "The system call returns a result the program can use.",
  },
];

const facts = [
  { value: "10", label: "modules" },
  { value: "39", label: "lessons" },
  { value: "Free", label: "to learn" },
];

function RequestTrace() {
  return (
    <figure className="relative mx-auto w-full max-w-2xl lg:ml-auto lg:max-w-none">
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <figcaption className="flex items-center justify-between border-b border-border px-5 py-4">
          <span>
            <span className="block text-sm font-semibold">One file read</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              A request, from application to kernel and back
            </span>
          </span>
          <span className="hidden rounded-md bg-muted px-2 py-1 font-mono text-[10px] text-muted-foreground sm:inline">
            EXAMPLE 01
          </span>
        </figcaption>

        <ol className="divide-y divide-border">
          {requestSteps.map(({ icon: Icon, title, code, detail }, index) => (
            <li key={title} className="landing-hero__step grid grid-cols-[2rem_1fr] gap-3 px-5 py-4">
              <span className="mt-0.5 grid size-8 place-items-center rounded-lg bg-primary/8 text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-5">
                  <span className="mr-2 font-mono text-[10px] text-muted-foreground">
                    0{index + 1}
                  </span>
                  {title}
                </p>
                <code className="mt-2 inline-block max-w-full truncate rounded-md bg-muted px-2 py-1 font-mono text-[10px] text-primary">
                  {code}
                </code>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="border-t border-border bg-muted/35 px-5 py-3">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <CircleDot className="size-3.5 shrink-0 text-primary" />
            One request connects processes, protection, memory, and I/O.
          </p>
        </div>
      </div>
    </figure>
  );
}

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="flex flex-col border-b border-border/70 lg:min-h-[calc(100svh-3.5rem)]">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 sm:px-6 lg:px-8">
        <div className="landing-hero__grid grid items-center gap-12 py-14 sm:py-18 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-10 xl:py-14">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/[0.06] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              A free, practical operating-systems course
            </p>
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
              Understand the software beneath the software.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
              Follow a real request from a program into the kernel and back. Learn
              how processes, memory, files, and devices fit together—with clear
              explanations and code you can reason about.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={user ? "/learn" : "/register"}
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
              >
                Start learning for free
                <ArrowRight className="size-4" />
              </Link>
              <a
                href="#curriculum"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 px-5 text-sm",
                )}
              >
                View the curriculum
              </a>
            </div>

            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              {["Code-first lessons", "No paywall", "Learn at your pace"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="size-3.5 text-primary" aria-hidden="true" />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          <RequestTrace />
        </div>

        <dl className="grid w-full grid-cols-3 border-t border-border/70 py-5">
          {facts.map(({ value, label }) => (
            <div key={label} className="px-3 first:pl-0 sm:px-5">
              <dt className="font-mono text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
                {value}
              </dt>
              <dd className="mt-1 text-xs text-muted-foreground">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
