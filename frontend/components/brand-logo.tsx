import { useId } from "react";

import { cn } from "@/lib/utils";

export type BrandLogoSize = "sm" | "md" | "lg";
export type BrandLogoTone = "auto" | "light";

type BrandLogoProps = {
  size?: BrandLogoSize;
  tone?: BrandLogoTone;
  badge?: string;
  hideText?: boolean;
  className?: string;
  textClassName?: string;
};

const SIZE_STYLES: Record<
  BrandLogoSize,
  { icon: string; text: string; gap: string; badge: string }
> = {
  sm: {
    icon: "size-[26px]",
    text: "text-[18px] leading-[22px] tracking-[-0.025em]",
    gap: "gap-2",
    badge: "px-2 py-0.5 text-[10px]",
  },
  md: {
    icon: "size-[30px]",
    text: "text-[21px] leading-[26px] tracking-[-0.025em]",
    gap: "gap-2.5",
    badge: "px-2.5 py-0.5 text-[12px]",
  },
  lg: {
    icon: "size-[34px]",
    text: "text-[23px] leading-[28px] tracking-[-0.03em]",
    gap: "gap-2.5",
    badge: "px-2.5 py-0.5 text-[12px]",
  },
};

export function BrandLogoMark({
  className,
}: {
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `oslearn-mark-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("book-logo-mark shrink-0", className)}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#65dc0d" />
          <stop offset="100%" stopColor="#46b500" />
        </linearGradient>
      </defs>

      {/* Rounded green base with subtle tactile bottom lip */}
      <rect x="1" y="2" width="30" height="29" rx="9" fill="#3a9400" />
      <rect x="1" y="1" width="30" height="28" rx="9" fill={`url(#${gradId})`} />

      {/* Subtle inner highlight along top edge */}
      <rect
        x="1.75"
        y="1.75"
        width="28.5"
        height="26.5"
        rx="8.25"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
      />

      {/* Open book cover backing */}
      <path
        d="M6.8 10.6c2.6-1 5.7-.6 9.2 1.4 3.5-2 6.6-2.4 9.2-1.4a1.2 1.2 0 0 1 .8 1.13v10.2c0 .75-.7 1.28-1.42 1.07-2.42-.72-5.18-.4-8.1 1.18a1 1 0 0 1-.96 0c-2.92-1.58-5.68-1.9-8.1-1.18A1.12 1.12 0 0 1 6 21.93v-10.2a1.2 1.2 0 0 1 .8-1.13Z"
        fill="#2f7d00"
        opacity="0.22"
        transform="translate(0 1)"
      />

      {/* Refined open book pages */}
      <path
        d="M7 9.6c2.7-.95 5.8-.55 9 1.45 3.2-2 6.3-2.4 9-1.45.6.21 1 .78 1 1.41v9.78c0 .72-.68 1.24-1.38 1.03-2.36-.7-5.05-.39-7.9 1.15a1.5 1.5 0 0 1-1.44 0c-2.85-1.54-5.54-1.85-7.9-1.15A1.08 1.08 0 0 1 6 20.79v-9.78c0-.63.4-1.2 1-1.41Z"
        fill="#ffffff"
      />

      {/* Center spine crease */}
      <path
        d="M16 11.15v11.6"
        stroke="#46b500"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Subtle page line accents */}
      <path
        d="M9.6 13.7c1.45-.18 2.85.05 4.2.72M9.6 16.7c1.35-.16 2.65.03 3.9.62"
        stroke="#46b500"
        strokeOpacity="0.35"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M22.4 13.7c-1.45-.18-2.85.05-4.2.72M22.4 16.7c-1.35-.16-2.65.03-3.9.62"
        stroke="#46b500"
        strokeOpacity="0.35"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({
  size = "md",
  tone = "auto",
  badge,
  hideText = false,
  className,
  textClassName,
}: BrandLogoProps) {
  const styles = SIZE_STYLES[size];
  const isLightOnly = tone === "light";

  return (
    <span
      className={cn(
        "book-logo inline-flex shrink-0 items-center whitespace-nowrap select-none",
        styles.gap,
        className,
      )}
    >
      <BrandLogoMark className={styles.icon} />

      {!hideText ? (
        <span
          className={cn(
            "font-['Nunito',system-ui,sans-serif] font-extrabold",
            styles.text,
            isLightOnly
              ? "text-[#1f2430]"
              : "text-[#1f2430] dark:text-foreground",
            textClassName,
          )}
        >
          <span className={isLightOnly ? "text-[#3c8c02]" : "text-[#3c8c02] dark:text-emerald-400"}>
            OS
          </span>
          <span>Learn</span>
        </span>
      ) : null}

      {badge ? (
        <span
          className={cn(
            "hidden items-center gap-1.5 rounded-full font-['Nunito',system-ui,sans-serif] font-extrabold sm:inline-flex",
            isLightOnly
              ? "bg-[#eefbe3] text-[#2b6b00]"
              : "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300",
            styles.badge,
          )}
        >
          <span className="size-1.5 rounded-full bg-[#58cc02]" />
          {badge}
        </span>
      ) : null}
    </span>
  );
}
