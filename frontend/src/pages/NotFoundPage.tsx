import { ArrowLeft, BookOpen, Compass, Cpu, HardDrive, Search } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Link } from "react-router-dom";

function BlobMascot({
  color,
  delay = 0,
  expression = "confused",
}: {
  color: string;
  delay?: number;
  expression?: "confused" | "happy" | "curious";
}) {
  return (
    <motion.svg
      className="h-[74px] w-[62px] flex-none sm:h-[88px] sm:w-[74px]"
      viewBox="0 0 64 76"
      aria-hidden="true"
      animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
      transition={{
        duration: 3.4,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
    >
      <path
        d="M32 6c15.2 0 25.2 10.8 25.2 26 0 16.2-10.6 26.2-25.8 26.2S6.8 48.4 6.8 33.2 17.2 6 32 6"
        fill={color}
      />
      <ellipse cx="24" cy="30" rx="3.4" ry="4.1" fill="#1f2a24" />
      <ellipse cx="40" cy="30" rx="3.4" ry="4.1" fill="#1f2a24" />
      <circle cx="25.2" cy="28.6" r="1.2" fill="#ffffff" />
      <circle cx="41.2" cy="28.6" r="1.2" fill="#ffffff" />
      {expression === "confused" ? (
        <path
          d="M25 42q3.5-3 7 0t7 0"
          fill="none"
          stroke="#1f2a24"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : expression === "curious" ? (
        <circle cx="32" cy="43" r="3.4" fill="#1f2a24" />
      ) : (
        <path
          d="M25.5 41q6.5 5 13 0"
          fill="none"
          stroke="#1f2a24"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
      <rect x="14" y="64" width="36" height="5" rx="2.5" fill="#1f2a24" opacity="0.14" />
    </motion.svg>
  );
}

export function NotFoundPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#eef6ef] px-4 py-10 font-['Figtree',system-ui,sans-serif] text-[#1f2a24] dark:bg-background dark:text-foreground">
        {/* Soft ambient green & yellow blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/4 size-[380px] rounded-full bg-[#2fa866]/15 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 size-[340px] rounded-full bg-[#f6c744]/20 blur-[90px]"
        />

        {/* Floating Animated OS Icons */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -12, 0], rotate: [-8, 4, -8] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute left-[10%] top-[18%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#d6e6d9] bg-white text-[#1e7a47] shadow-sm md:flex dark:border-border dark:bg-card"
        >
          <Cpu className="size-6" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 10, 0], rotate: [8, -4, 8] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          className="pointer-events-none absolute right-[12%] top-[22%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#f5d98b] bg-[#fff4d6] text-[#8a5a00] shadow-sm md:flex dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <Search className="size-6" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -10, 0], rotate: [6, -6, 6] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          className="pointer-events-none absolute bottom-[20%] left-[14%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#ffd8c7] bg-[#fff1ec] text-[#c2410c] shadow-sm md:flex dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-200"
        >
          <HardDrive className="size-6" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 12, 0], rotate: [-6, 8, -6] }}
          transition={{ duration: 5.4, repeat: Infinity, ease: "easeInOut", delay: 1.1 }}
          className="pointer-events-none absolute bottom-[18%] right-[14%] hidden size-12 items-center justify-center rounded-[16px] border-2 border-b-4 border-solid border-[#c9b3ff] bg-[#f1eaff] text-[#5b2bb5] shadow-sm md:flex dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
        >
          <Compass className="size-6" />
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex w-full max-w-[540px] flex-col items-center rounded-[28px] border-2 border-b-[6px] border-solid border-[#d6e6d9] bg-white px-6 py-10 text-center shadow-[0px_24px_60px_-24px_rgba(31,42,36,0.2)] sm:px-10 sm:py-12 dark:border-border dark:bg-card"
        >
          {/* Floating badge */}
          <motion.span
            animate={{ rotate: [-3, 2, -3] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-solid border-[#f5d98b] bg-[#fff4d6] px-3.5 py-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium uppercase tracking-[0.14em] text-[#8a5a00] dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
          >
            404 · Page fault
          </motion.span>

          {/* Animated 4 [Blob] 4 Display */}
          <div className="mt-6 flex items-center justify-center gap-2 sm:gap-4">
            <span className="font-['Gabarito',system-ui,sans-serif] text-[72px] font-extrabold leading-none text-[#1f2a24] sm:text-[92px] dark:text-foreground">
              4
            </span>
            <BlobMascot color="#2fa866" expression="confused" delay={0} />
            <span className="font-['Gabarito',system-ui,sans-serif] text-[72px] font-extrabold leading-none text-[#1f2a24] sm:text-[92px] dark:text-foreground">
              4
            </span>
          </div>

          {/* Two mini sidekick blobs */}
          <div className="mt-1 flex items-center justify-center gap-3">
            <motion.span
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
              className="size-3 rounded-full bg-[#ff7a59]"
              aria-hidden="true"
            />
            <motion.span
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.45 }}
              className="size-3 rounded-full bg-[#f6c744]"
              aria-hidden="true"
            />
            <motion.span
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.7 }}
              className="size-3 rounded-full bg-[#58cc02]"
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-6 text-balance font-['Gabarito',system-ui,sans-serif] text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-[#1f2a24] sm:text-[34px] sm:leading-[40px] dark:text-foreground">
            This page got swapped out of memory
          </h1>

          <p className="mx-auto mt-3 max-w-[38ch] text-[15.5px] leading-[24px] text-[#5b6b62] dark:text-muted-foreground">
            The address you requested isn&apos;t mapped in the page table. Let&apos;s
            schedule your process back to a real page.
          </p>

          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-b-4 border-solid border-[#46a302] bg-[#58cc02] px-6 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2"
            >
              <ArrowLeft className="size-4 stroke-[2.5]" aria-hidden="true" />
              <span>Back home</span>
            </Link>
            <Link
              to="/learn"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-6 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold text-[#1f2a24] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2fa866] dark:border-border dark:bg-card dark:text-foreground"
            >
              <BookOpen className="size-4 text-[#2fa866]" aria-hidden="true" />
              <span>Browse lessons</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
