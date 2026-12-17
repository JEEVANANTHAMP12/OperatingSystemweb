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
        "sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </header>
  );
}
