import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function TopBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-md",
        className,
      )}
    >
      {children}
    </header>
  );
}
