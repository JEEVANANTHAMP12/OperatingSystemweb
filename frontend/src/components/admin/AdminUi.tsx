import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type StatusTone = "ok" | "warn" | "error";

export function StatusDot({ tone }: { tone: StatusTone }) {
  return (
    <span className="relative flex size-2.5">
      {tone === "ok" ? (
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60" />
      ) : null}
      <span
        className={cn(
          "relative inline-flex size-2.5 rounded-full",
          tone === "ok" && "bg-emerald-500",
          tone === "warn" && "bg-amber-500",
          tone === "error" && "bg-destructive",
        )}
      />
    </span>
  );
}

export function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0 font-['Nunito',system-ui,sans-serif]">
      <p className="text-[12.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-[16px] font-extrabold leading-snug tabular-nums text-[#1f2430] dark:text-foreground">
        {value}
      </p>
      {hint ? (
        <p
          className="truncate text-[12px] font-semibold text-[#6b7280] dark:text-muted-foreground"
          title={hint}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="animate-os-fade-in flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-['Nunito',system-ui,sans-serif] text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] text-[#1f2430] dark:text-foreground sm:text-[32px] sm:leading-[38px]">
          {title}
        </h1>
        <p className="mt-1 font-['Nunito',system-ui,sans-serif] text-[15px] font-semibold text-[#6b7280] dark:text-muted-foreground">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-md bg-muted", className)}
    />
  );
}

/** Immediate layout for the admin dashboards while the first response lands. */
export function AdminPageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading admin data…</span>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border/70 bg-card p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="size-2.5 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-6 w-28" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-2.5 w-14" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-2.5 w-14" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border/70 bg-card p-5 shadow-sm"
          >
            <Skeleton className="h-4 w-36" />
            <Skeleton className="mt-2 h-3 w-56" />
            <div className="mt-5 space-y-3">
              {Array.from({ length: 4 }).map((__, row) => (
                <div key={row} className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-2.5 w-1/4" />
                  </div>
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
