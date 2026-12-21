import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 pb-2.5 last:border-0 last:pb-0">
      <dt className="shrink-0 text-[13px] font-semibold text-muted-foreground">
        {label}
      </dt>
      <dd
        className={cn(
          "min-w-0 break-words text-right text-[13px] font-bold text-foreground",
          mono && "font-mono text-[11px] font-medium",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
