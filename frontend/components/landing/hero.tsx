import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Database,
  FileCode2,
  Layers3,
  LockKeyhole,
  Radio,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button-variants";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const systemLayers = [
  { icon: FileCode2, label: "Your program", detail: "user space" },
  { icon: LockKeyhole, label: "System call", detail: "the boundary" },
  { icon: Cpu, label: "The kernel", detail: "the coordinator" },
  { icon: Database, label: "Your hardware", detail: "memory · disk · CPU" },
];

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="landing-hero relative overflow-hidden border-b border-border/70">
      <div className="landing-hero__glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-14 pt-16 sm:px-6 sm:pb-20 sm:pt-20 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:px-8 lg:py-16">
        <div className="animate-os-fade-up max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground shadow-sm">
            <span className="size-1.5 rounded-full bg-primary" />
            A free operating systems course
          </p>
          <h1 className="mt-7 text-balance text-[clamp(3.2rem,7vw,6.6rem)] font-medium leading-[0.94] tracking-[-0.065em]">
            Get curious
            <br />
            about the{" "}
            <span className="font-display font-normal italic text-primary">
              invisible.
            </span>
          </h1>
          <p className="mt-7 max-w-lg text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Everything your computer does has a story underneath. Learn how
            operating systems work—from the first process to the last byte.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to={user ? "/learn" : "/register"}
              className={cn(
                buttonVariants({ size: "lg" }),
                "group h-12 rounded-full px-6 text-sm",
              )}
            >
              Start learning for free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#curriculum"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-12 rounded-full px-6 text-sm",
              )}
            >
              Explore the course
              <ArrowDown className="size-4" />
            </a>
          </div>

          <div className="mt-10 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="flex -space-x-2" aria-hidden="true">
              {["bg-primary", "bg-foreground/70", "bg-primary/50"].map((tone) => (
                <span
                  key={tone}
                  className={cn(
                    "grid size-7 place-items-center rounded-full border-2 border-background text-background",
                    tone,
                  )}
                >
                  <Radio className="size-3" />
                </span>
              ))}
            </div>
            <span>
              <strong className="font-semibold text-foreground">10 modules</strong>
              {" · "}39 lessons{" · "}always free
            </span>
          </div>
        </div>

        <div className="landing-hero__art animate-os-fade-up relative mx-auto w-full max-w-lg [animation-delay:120ms] lg:ml-auto">
          <div className="landing-hero__orbit landing-parallax-layer absolute inset-0 rounded-[2rem]" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[1.65rem] border border-border/80 bg-card/90 p-5 shadow-[0_30px_90px_-40px_color-mix(in_oklch,var(--foreground)_25%,transparent)] backdrop-blur-md sm:p-7">
            <div className="flex items-center justify-between border-b border-border/70 pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.17em] text-muted-foreground">
                  Under the hood
                </p>
                <p className="mt-1 text-sm font-medium">A system, at a glance</p>
              </div>
              <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                <Layers3 className="size-4" />
              </span>
            </div>

            <div className="relative mt-5">
              <div className="absolute bottom-8 left-[1.15rem] top-8 border-l border-dashed border-primary/35" aria-hidden="true" />
              <ol className="space-y-2.5">
                {systemLayers.map(({ icon: Icon, label, detail }, index) => (
                  <li
                    key={label}
                    className="group relative flex items-center gap-4 rounded-xl border border-transparent bg-background/70 p-3.5 transition-colors hover:border-border hover:bg-background"
                  >
                    <span className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-primary">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                        {detail}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">
                      0{index + 1}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-primary px-4 py-3.5 text-primary-foreground">
              <span className="text-xs font-medium">Every layer has a story.</span>
              <ArrowUpRight className="size-4" />
            </div>
          </div>
          <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            From application to hardware, and back again
          </p>
        </div>
      </div>
    </section>
  );
}
