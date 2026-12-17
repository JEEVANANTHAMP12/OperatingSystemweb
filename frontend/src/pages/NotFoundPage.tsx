import { ArrowLeft, Cpu } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export function NotFoundPage() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[380px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-300/25 blur-[110px] dark:bg-blue-500/15" />
      <div className="relative max-w-lg rounded-[32px] border border-border/80 bg-gradient-to-b from-[#f2f6fc] via-[#eff4fc] to-[#eaf1fb] px-8 py-12 text-center shadow-xs dark:from-[#0f172a] dark:via-[#111c33] dark:to-[#13203b]">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs">
          <Cpu className="size-6" />
        </span>
        <p className="mt-6 inline-flex items-center rounded-full border border-border/80 bg-card/90 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          404 · page not found
        </p>
        <h1 className="mt-4 text-balance text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
          That page never made it into memory.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          The address you requested is unmapped. Head back to a valid page and keep
          learning.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link
            to="/"
            className={cn(buttonVariants({ size: "lg" }), "px-6 text-sm")}
          >
            <ArrowLeft className="size-4" />
            Back home
          </Link>
          <Link
            to="/learn"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "px-6 text-sm",
            )}
          >
            Browse lessons
          </Link>
        </div>
      </div>
    </div>
  );
}
