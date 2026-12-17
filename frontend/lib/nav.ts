import { cn } from "@/lib/utils";

/**
 * Minimal desktop nav item: text only, with a quiet underline that grows from
 * the centre when active. The link fills the bar height so the underline sits
 * on the header's baseline.
 */
export function topNavLinkClass(active: boolean, className?: string): string {
  return cn(
    "relative inline-flex h-14 items-center px-3 text-[13px] font-medium text-muted-foreground",
    "transition-colors duration-200 ease-out hover:text-foreground",
    "after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:rounded-full after:bg-foreground",
    "after:scale-x-0 after:opacity-0 after:transition-[transform,opacity] after:duration-300 after:ease-[cubic-bezier(0.16,1,0.3,1)]",
    "motion-reduce:after:transition-none",
    active && "text-foreground after:scale-x-100 after:opacity-100",
    className,
  );
}

export function pillNavLinkClass(active: boolean, className?: string): string {
  return topNavLinkClass(
    active,
    cn(
      "h-9 gap-2 rounded-full px-3.5 text-xs after:hidden",
      active
        ? "bg-card text-accent-foreground shadow-xs ring-1 ring-border/70"
        : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
      className,
    ),
  );
}
