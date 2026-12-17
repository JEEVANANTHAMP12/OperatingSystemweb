import { useCallback, useState, type PointerEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type MagicCardProps = {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
};

/**
 * Interactive card that tracks cursor movement with a soft radial spotlight.
 */
export function MagicCard({
  children,
  className,
  spotlightColor = "rgba(59, 130, 246, 0.14)",
}: MagicCardProps) {
  const [coords, setCoords] = useState({ x: 0, y: 0, visible: false });

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setCoords({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      visible: true,
    });
  }, []);

  const handlePointerLeave = useCallback(() => {
    setCoords((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("group relative overflow-hidden", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: coords.visible ? 1 : 0,
          background: `radial-gradient(280px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
