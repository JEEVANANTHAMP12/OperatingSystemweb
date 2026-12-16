import { ArrowLeft, Cpu } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export function NotFoundPage() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
      <div className="relative text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Cpu className="size-6" />
        </span>
        <p className="mt-6 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
          404 · page not found
        </p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          That page never made it into memory.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
          The address you requested is unmapped. Head back to a valid page and keep
          learning.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link
            to="/"
            className={cn(buttonVariants({ size: "lg" }), "h-10 px-4 text-sm")}
          >
            <ArrowLeft className="size-4" />
            Back home
          </Link>
          <Link
            to="/learn"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-10 px-4 text-sm",
            )}
          >
            Browse lessons
          </Link>
        </div>
      </div>
    </div>
  );
}
