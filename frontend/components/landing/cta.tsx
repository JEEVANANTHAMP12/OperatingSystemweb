import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

import { buttonVariants } from "@/components/ui/button-variants";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const promises = ["Free curriculum", "No credit card", "Progress saved"];

export function Cta() {
  const { user } = useAuth();

  return (
    <section className="border-t border-border/70 bg-muted/25">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-primary">
            Next step
          </p>
          <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
            Build a clear understanding of operating systems.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Start with the foundations, follow real system behavior, and practice
            concepts at your own pace.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <Link
            to={user ? "/learn" : "/register"}
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
          >
            {user ? "Continue learning" : "Create a free account"}
            <ArrowRight className="size-4" />
          </Link>
          <a
            href="#curriculum"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 px-5 text-sm",
            )}
          >
            Review the syllabus
          </a>
        </div>

        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground lg:col-span-2">
          {promises.map((promise) => (
            <li key={promise} className="flex items-center gap-2">
              <Check className="size-3.5 text-primary" aria-hidden="true" />
              {promise}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
