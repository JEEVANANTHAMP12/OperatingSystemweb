import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/** Pulse-animated placeholder for loading states. */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted/70", className)}
      aria-hidden="true"
    />
  );
}
