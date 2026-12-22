import type { ReactNode } from "react";

/**
 * Shared SVG primitives for the hand-drawn lesson figures.
 *
 * Every figure follows the same conventions: a 960×580 viewBox, a mono
 * section label at the top-left, a bottom caption, light/dark theme classes,
 * and arrows drawn with the `Arrow` helper so markers stay consistent.
 */

export type Tone =
  | "slate"
  | "indigo"
  | "sky"
  | "emerald"
  | "amber"
  | "rose"
  | "violet";

const ARROW_COLORS: Record<Tone, string> = {
  slate: "var(--muted-foreground)",
  indigo: "var(--primary)",
  sky: "var(--chart-3)",
  emerald: "var(--chart-1)",
  amber: "var(--chart-2)",
  rose: "var(--destructive)",
  violet: "var(--chart-4)",
};

export function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      {(Object.keys(ARROW_COLORS) as Tone[]).map((tone) => (
        <marker
          key={tone}
          id={`${uid}-${tone}`}
          viewBox="0 0 10 10"
          refX="8.5"
          refY={5}
          markerWidth={6}
          markerHeight={6}
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 Z" fill={ARROW_COLORS[tone]} />
        </marker>
      ))}
    </defs>
  );
}

/** Faint 24px grid used as the figure background. */
export function Grid({
  uid,
  w = 960,
  h = 580,
}: {
  uid: string;
  w?: number;
  h?: number;
}) {
  return (
    <>
      <defs>
        <pattern
          id={`${uid}-grid`}
          width={24}
          height={24}
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.06}
            strokeWidth={1}
          />
        </pattern>
      </defs>
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={8}
        fill={`url(#${uid}-grid)`}
        className="text-slate-500"
      />
    </>
  );
}

type ArrowProps = {
  d: string;
  uid: string;
  tone?: Tone;
  label?: string;
  lx?: number;
  ly?: number;
  anchor?: "start" | "middle" | "end";
  dashed?: boolean;
  width?: number;
};

export function Arrow({
  d,
  uid,
  tone = "slate",
  label,
  lx,
  ly,
  anchor = "middle",
  dashed,
  width = 1.8,
}: ArrowProps) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={ARROW_COLORS[tone]}
        strokeWidth={width}
        strokeDasharray={dashed ? "6 5" : undefined}
        markerEnd={`url(#${uid}-${tone})`}
      />
      {label ? (
        <text
          x={lx}
          y={ly}
          textAnchor={anchor}
          className="fill-slate-500 text-[10.5px] font-medium dark:fill-slate-400"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}

/** Top-left mono section label every figure carries. */
export function FigureLabel({ children }: { children: ReactNode }) {
  return (
    <text
      x={36}
      y={34}
      className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400"
    >
      {children}
    </text>
  );
}

/** Centered bottom caption. */
export function FigureCaption({ children }: { children: ReactNode }) {
  return (
    <text
      x={480}
      y={556}
      textAnchor="middle"
      className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
    >
      {children}
    </text>
  );
}
