import Link from "next/link";
import { BookOpen, Check, Cpu, Sparkles } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

const benefits = [
  "Six modules, from first principles to the network stack",
  "Code-first explanations instead of hand-waving",
  "Free forever — no credit card, no upsell",
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Cpu className="size-4" />
            </span>
            OS<span className="-ml-1.5 text-muted-foreground">.learn</span>
          </Link>
          <ThemeToggle />
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="underline-offset-4 hover:underline">
            Back to home
          </Link>
          {" · "}
          Free forever
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-zinc-950 text-zinc-100 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-10 size-72 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">
          <Sparkles className="size-3.5 text-sky-400" />
          Learn the machine
        </div>

        <div className="relative max-w-md">
          <p className="text-balance text-2xl font-medium leading-snug tracking-tight">
            “The operating system is the most important software you will ever use and
            the one you understand the least.”
          </p>
          <ul className="mt-8 space-y-3">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-sm text-zinc-300">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <Check className="size-3" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-xl border border-white/10 bg-white/5 p-4 font-mono text-[12px] leading-relaxed text-zinc-400">
          <p className="text-zinc-500">$ cat /proc/self/status</p>
          <p>
            <span className="text-sky-400">Name:</span> os-learn
          </p>
          <p>
            <span className="text-sky-400">State:</span> learning
          </p>
          <p>
            <span className="text-sky-400">Threads:</span> 1 curious human
          </p>
          <p className="mt-2 flex items-center gap-2">
            <BookOpen className="size-3.5" />
            next: process scheduling
          </p>
        </div>
      </aside>
    </div>
  );
}
