import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  const centered = align === "center" && !action;

  return (
    <div
      className={cn(
        centered
          ? "mx-auto flex max-w-2xl flex-col items-center text-center"
          : "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn(centered ? "flex flex-col items-center" : "max-w-2xl")}>
        {eyebrow ? (
          <span className="mb-4 inline-flex items-center rounded-full bg-[var(--landing-blue-soft)] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase">
            {eyebrow}
          </span>
        ) : null}
        <h2 className="landing-display text-balance text-3xl font-medium tracking-[-0.03em] text-[var(--landing-ink)] sm:text-[42px] sm:leading-[1.12]">
          {title}
        </h2>
        {description ? (
          <p className="mt-4 max-w-xl text-pretty text-[16px] leading-relaxed text-[var(--landing-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
