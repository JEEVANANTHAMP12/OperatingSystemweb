import { cn } from "@/lib/utils";

/**
 * Clean landing-style desktop nav link: plain typography with a crisp
 * animated underline directly beneath the label when active.
 */
export function landingNavLinkClass(active: boolean, className?: string): string {
  return cn(
    "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 text-[14px] font-medium transition-colors duration-200",
    "after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:origin-center after:rounded-full after:bg-foreground",
    "after:transition-[transform,opacity] after:duration-250 after:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:after:transition-none",
    active
      ? "text-foreground after:scale-x-100 after:opacity-100"
      : "text-muted-foreground hover:text-foreground after:scale-x-0 after:opacity-0",
    className,
  );
}

/**
 * Minimal desktop nav item anchored to the bar baseline.
 */
export function topNavLinkClass(active: boolean, className?: string): string {
  return cn(
    "relative inline-flex h-16 items-center px-3 text-[13px] font-medium text-muted-foreground",
    "transition-colors duration-200 ease-out hover:text-foreground",
    "after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:rounded-full after:bg-foreground",
    "after:scale-x-0 after:opacity-0 after:transition-[transform,opacity] after:duration-300 after:ease-[cubic-bezier(0.16,1,0.3,1)]",
    "motion-reduce:after:transition-none",
    active && "text-foreground after:scale-x-100 after:opacity-100",
    className,
  );
}

export function pillNavLinkClass(active: boolean, className?: string): string {
  return landingNavLinkClass(active, className);
}

export function getLearnerRouteOrder(pathname: string): number {
  if (pathname.startsWith("/dashboard")) return 0;
  if (pathname.startsWith("/learn") || pathname.startsWith("/challenge")) return 1;
  if (pathname.startsWith("/curriculum")) return 2;
  if (pathname.startsWith("/profile")) return 3;
  return -1;
}

export function getAdminRouteOrder(pathname: string): number {
  if (pathname === "/admin") return 0;
  if (pathname.startsWith("/admin/users")) return 1;
  if (pathname.startsWith("/admin/analytics")) return 2;
  if (pathname.startsWith("/admin/emails")) return 3;
  if (pathname.startsWith("/admin/system")) return 4;
  if (pathname.startsWith("/admin/profile")) return 5;
  return -1;
}
