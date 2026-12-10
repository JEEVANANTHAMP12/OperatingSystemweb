import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const promises = ["Free forever", "No credit card", "No upsell"];

export function Cta() {
  const { user } = useAuth();

  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-muted/20 px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-violet-500/10 blur-3xl" />

          <div className="relative max-w-2xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-sky-600 dark:text-sky-400">
              <span className="mr-2 text-muted-foreground/60">//</span>
              ready when you are
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Start with the fundamentals. Finish with the kernel.
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
              Read the first lesson in minutes, create a free account when you want to
              track your progress, and keep everything you learn.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={user ? "/learn" : "/register"}
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
              >
                Read the first lesson
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={user ? "/dashboard" : "/curriculum"}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 border-background/40 bg-background/60 px-5 text-sm backdrop-blur",
                )}
              >
                {user ? "Go to dashboard" : "Browse curriculum"}
              </Link>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] text-muted-foreground">
              {promises.map((promise) => (
                <li key={promise} className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-emerald-500" />
                  {promise}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
