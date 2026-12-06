import { BookOpen, Layers, LayoutDashboard, User } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (pathname: string) => pathname === "/dashboard",
  },
  {
    to: "/learn",
    label: "Learn",
    icon: BookOpen,
    match: (pathname: string) => pathname.startsWith("/learn"),
  },
  {
    to: "/curriculum",
    label: "Curriculum",
    icon: Layers,
    match: (pathname: string) => pathname.startsWith("/curriculum"),
  },
  {
    to: "/profile",
    label: "Profile",
    icon: User,
    match: (pathname: string) => pathname === "/profile",
  },
];

/** Fixed bottom navigation bar shown only on mobile screens (< md). */
export function MobileBottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/85 backdrop-blur-lg md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center px-2">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="mobile-nav-indicator"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-600 dark:bg-indigo-400"
                />
              ) : null}
              <Icon
                className={cn(
                  "size-5 transition-transform",
                  active && "text-indigo-600 dark:text-indigo-400",
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
