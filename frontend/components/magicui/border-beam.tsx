import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

type BorderBeamProps = {
  className?: string;
  duration?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
};

/**
 * Animated light beam that sweeps smoothly along a card's rounded border.
 */
export function BorderBeam({
  className,
  duration = 8,
  delay = 0,
  colorFrom = "#3b82f6",
  colorTo = "#60a5fa",
}: BorderBeamProps) {
  const style = {
    "--beam-duration": `${duration}s`,
    "--beam-delay": `${delay}s`,
    "--beam-from": colorFrom,
    "--beam-to": colorTo,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]",
        className,
      )}
    >
      <div className="magic-border-beam absolute inset-[-100%] motion-reduce:hidden" />
    </div>
  );
}
