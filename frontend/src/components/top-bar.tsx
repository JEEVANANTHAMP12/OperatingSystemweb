import type { ReactNode } from "react";

import { useScrolled } from "@/src/hooks/use-scrolled";
import { cn } from "@/lib/utils";

/**
 * Shared top bar shell. Uses a medium frosted blur (12px) and only transitions
 * cheap paint properties — the blur itself is never animated, so scrolling
 * stays smooth on low-end devices.
 */
export function TopBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const scrolled = useScrolled(8);

  return (
    <header
      data-scrolled={scrolled ? "true" : "false"}
      className={cn(
        "sticky top-0 z-50 border-b border-transparent bg-background/70 backdrop-blur-md backdrop-saturate-150",
        "transition-[background-color,border-color,box-shadow] duration-300 ease-out",
        "data-[scrolled=true]:border-border/60 data-[scrolled=true]:bg-background/85",
        "data-[scrolled=true]:shadow-[0_8px_28px_-24px_rgba(15,23,42,0.45)]",
        "motion-reduce:transition-none",
        className,
      )}
    >
      {children}
    </header>
  );
}
