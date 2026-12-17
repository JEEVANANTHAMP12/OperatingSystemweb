import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Subtle swept light shimmer across status pills and badges.
 */
export function AnimatedShinyText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "magic-shiny-text inline-block bg-gradient-to-r from-current via-[#2563eb] to-current bg-[length:220%_100%] bg-clip-text dark:via-[#93c5fd]",
        className,
      )}
    >
      {children}
    </span>
  );
}
