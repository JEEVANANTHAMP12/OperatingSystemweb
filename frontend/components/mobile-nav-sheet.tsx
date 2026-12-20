import { useState } from "react";
import { ArrowUpRight, Loader2, Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useTheme } from "@/components/theme-context";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type MobileSheetLink = {
  label: string;
  to: string;
  active?: boolean;
  external?: boolean;
};

type MobileNavSheetProps = {
  brandTo: string;
  badgeText?: string;
  links: MobileSheetLink[];
  signingOut?: boolean;
  onSignOut: () => void | Promise<void>;
  triggerClassName?: string;
};

/**
 * Editorial left slide-over Sheet drawer shared by learner and admin headers,
 * matching the landing page's frosted mobile navigation pattern.
 */
export function MobileNavSheet({
  brandTo,
  badgeText,
  links,
  signingOut = false,
  onSignOut,
  triggerClassName = "md:hidden",
}: MobileNavSheetProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function go(to: string) {
    setOpen(false);
    navigate(to);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className={cn(
          "inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-border/80 bg-secondary/80 text-foreground backdrop-blur-md transition-all duration-200 hover:border-primary/45 hover:bg-accent active:scale-95",
          triggerClassName,
        )}
      >
        <Menu
          className={cn(
            "size-4.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            open && "rotate-90 scale-75 opacity-0",
          )}
        />
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        className="flex w-[min(86vw,340px)] flex-col justify-between gap-0 rounded-r-[24px] border-r border-border/80 bg-background/90 px-7 py-6 shadow-2xl backdrop-blur-2xl sm:max-w-sm"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between">
            <Link
              to={brandTo}
              onClick={() => setOpen(false)}
              className="flex items-baseline gap-1"
            >
              <SheetTitle className="font-heading text-[22px] font-semibold tracking-[-0.03em] text-foreground">
                OS.learn
              </SheetTitle>
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary"
              />
              {badgeText ? (
                <span className="ml-1.5 rounded-full border border-border/80 bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-foreground">
                  {badgeText}
                </span>
              ) : null}
            </Link>

            <SheetClose
              aria-label="Close navigation menu"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-all duration-200 hover:rotate-90 hover:bg-secondary hover:text-foreground"
            >
              <X className="size-5 stroke-[1.75]" />
            </SheetClose>
          </div>

          <nav
            aria-label="Workspace mobile navigation"
            className="mt-8 flex flex-1 flex-col gap-3.5 overflow-y-auto pr-1"
          >
            {links.map((item, idx) =>
              item.external ? (
                <a
                  key={item.label}
                  href={item.to}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  style={{ animationDelay: `${35 + idx * 40}ms` }}
                  className="animate-os-menu-item-in group flex items-center justify-between py-1 text-[20px] font-normal tracking-[-0.02em] text-foreground transition-colors hover:text-accent-foreground"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                </a>
              ) : (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => go(item.to)}
                  style={{ animationDelay: `${35 + idx * 40}ms` }}
                  className={cn(
                    "animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] transition-colors",
                    item.active
                      ? "font-medium text-primary"
                      : "text-foreground hover:text-accent-foreground",
                  )}
                >
                  {item.label}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={signingOut}
              onClick={() => {
                setOpen(false);
                void onSignOut();
              }}
              style={{ animationDelay: `${35 + links.length * 40}ms` }}
              className="animate-os-menu-item-in inline-flex cursor-pointer items-center gap-2 py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-muted-foreground transition-colors hover:text-destructive disabled:opacity-60"
            >
              {signingOut ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>

            <div
              style={{ animationDelay: `${75 + links.length * 40}ms` }}
              className="animate-os-menu-item-in pt-4"
            >
              <div
                role="group"
                aria-label="Color theme"
                className="inline-flex rounded-xl border border-border/80 bg-secondary p-1 backdrop-blur-sm"
              >
                {(["light", "dark"] as const).map((mode) => {
                  const active = resolvedTheme === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTheme(mode)}
                      className={cn(
                        "cursor-pointer rounded-lg px-4 py-1.5 text-xs font-medium capitalize transition-all duration-200",
                        active
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}
