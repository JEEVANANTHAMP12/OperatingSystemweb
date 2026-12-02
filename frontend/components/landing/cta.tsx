import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const promises = ["Free forever", "No credit card", "No upsell"];

export function Cta() {
  const { user } = useAuth();

  return (
    <section className="border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-sky-500/10 via-violet-500/10 to-emerald-500/10 p-8 sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
          <div className="relative max-w-2xl">
            <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Start with the fundamentals. Finish with the kernel.
            </h2>
            <p className="mt-4 max-w-xl text-muted-foreground">
              Read the first lesson in minutes, create a free account when you want to
              track your progress, and keep everything you learn.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/learn"
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
              >
                Read the first lesson
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={user ? "/dashboard" : "/register"}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 border-background/40 bg-background/60 px-5 text-sm backdrop-blur",
                )}
              >
                {user ? "Go to dashboard" : "Create free account"}
              </Link>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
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
