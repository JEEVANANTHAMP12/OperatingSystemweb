import { useId } from "react";

import { cn } from "@/lib/utils";

type DotPatternProps = {
  className?: string;
  spacing?: number;
  dotRadius?: number;
};

/**
 * Subtle SVG dot matrix background layer with optional edge fade via utility classes.
 */
export function DotPattern({
  className,
  spacing = 22,
  dotRadius = 1.1,
}: DotPatternProps) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full fill-blue-500/20 dark:fill-blue-400/15",
        className,
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width={spacing}
          height={spacing}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={spacing / 2} cy={spacing / 2} r={dotRadius} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
