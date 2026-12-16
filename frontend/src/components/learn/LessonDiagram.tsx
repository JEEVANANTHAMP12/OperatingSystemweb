import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

import {
  getLessonDiagramKey,
  type LessonDiagramKey as DiagramKey,
} from "@/lib/lesson";
import { cn } from "@/lib/utils";

/**
 * Hand-drawn SVG architecture diagrams for each lesson.
 *
 * The lesson Markdown ships ASCII "diagrams" inside fenced code blocks. In the
 * app we drop those and render these instead: they scale cleanly, respect the
 * light/dark theme, and are readable on small screens (the wrapper scrolls).
 */

type Tone =
  | "slate"
  | "indigo"
  | "sky"
  | "emerald"
  | "amber"
  | "rose"
  | "violet";

const TONES: Record<Tone, { box: string; title: string; sub: string }> = {
  slate: {
    box: "fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700",
    title: "fill-slate-900 dark:fill-slate-100",
    sub: "fill-slate-500 dark:fill-slate-400",
  },
  indigo: {
    box: "fill-indigo-50 stroke-indigo-200 dark:fill-indigo-500/10 dark:stroke-indigo-400/30",
    title: "fill-indigo-950 dark:fill-indigo-100",
    sub: "fill-indigo-600/80 dark:fill-indigo-300/80",
  },
  sky: {
    box: "fill-sky-50 stroke-sky-200 dark:fill-sky-500/10 dark:stroke-sky-400/30",
    title: "fill-sky-950 dark:fill-sky-100",
    sub: "fill-sky-600/80 dark:fill-sky-300/80",
  },
  emerald: {
    box: "fill-emerald-50 stroke-emerald-200 dark:fill-emerald-500/10 dark:stroke-emerald-400/30",
    title: "fill-emerald-950 dark:fill-emerald-100",
    sub: "fill-emerald-600/80 dark:fill-emerald-300/80",
  },
  amber: {
    box: "fill-amber-50 stroke-amber-200 dark:fill-amber-500/10 dark:stroke-amber-400/30",
    title: "fill-amber-950 dark:fill-amber-100",
    sub: "fill-amber-600/80 dark:fill-amber-300/80",
  },
  rose: {
    box: "fill-rose-50 stroke-rose-200 dark:fill-rose-500/10 dark:stroke-rose-400/30",
    title: "fill-rose-950 dark:fill-rose-100",
    sub: "fill-rose-600/80 dark:fill-rose-300/80",
  },
  violet: {
    box: "fill-violet-50 stroke-violet-200 dark:fill-violet-500/10 dark:stroke-violet-400/30",
    title: "fill-violet-950 dark:fill-violet-100",
    sub: "fill-violet-600/80 dark:fill-violet-300/80",
  },
};

const ARROW_COLORS: Record<Tone, string> = {
  slate: "#94a3b8",
  indigo: "#818cf8",
  sky: "#38bdf8",
  emerald: "#34d399",
  amber: "#fbbf24",
  rose: "#fb7185",
  violet: "#a78bfa",
};

function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      {(Object.keys(ARROW_COLORS) as Tone[]).map((tone) => (
        <marker
          key={tone}
          id={`${uid}-${tone}`}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 Z" fill={ARROW_COLORS[tone]} />
        </marker>
      ))}
    </defs>
  );
}

type BoxProps = {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle?: string;
  tone?: Tone;
  titleSize?: number;
  mono?: boolean;
};

function Box({
  x,
  y,
  w,
  h,
  title,
  subtitle,
  tone = "slate",
  titleSize = 14,
  mono,
}: BoxProps) {
  const style = TONES[tone];
  const titleClass =
    titleSize <= 11 ? "text-[11px]" : titleSize <= 12 ? "text-[12px]" : "text-[14px]";
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={12}
        strokeWidth={1.5}
        className={style.box}
      />
      <text
        x={x + w / 2}
        y={subtitle ? y + h / 2 - 3 : y + h / 2 + 5}
        textAnchor="middle"
        className={cn(
          "font-semibold",
          titleClass,
          style.title,
          mono && "font-mono",
        )}
      >
        {title}
      </text>
      {subtitle ? (
        <text
          x={x + w / 2}
          y={y + h / 2 + 15}
          textAnchor="middle"
          className={cn("text-[10.5px] font-medium", style.sub)}
        >
          {subtitle}
        </text>
      ) : null}
    </g>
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

function Arrow({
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

function Caption({ children }: { children: ReactNode }) {
  return (
    <text
      x={480}
      y={548}
      textAnchor="middle"
      className="fill-slate-500 text-[11px] dark:fill-slate-400"
    >
      {children}
    </text>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. System architecture                                                     */
/* -------------------------------------------------------------------------- */

function SystemArchitecture() {
  const uid = "sys";
  return (
    <svg viewBox="0 0 960 560" role="img" aria-labelledby="sys-title" className="h-auto w-full">
      <title id="sys-title">System architecture: user space, kernel space and hardware</title>
      <Defs uid={uid} />

      {/* User space */}
      <rect x={24} y={20} width={912} height={170} rx={20} strokeWidth={1.5} className={TONES.indigo.box} />
      <text x={44} y={48} className="fill-indigo-600 text-[11px] font-semibold tracking-[0.18em] dark:fill-indigo-300">
        USER SPACE · RING 3
      </text>
      <Box x={60} y={78} w={240} h={76} title="Shell" subtitle="bash, zsh, fish" tone="indigo" />
      <Box x={360} y={78} w={240} h={76} title="Web Browser" subtitle="renderer + network" tone="sky" />
      <Box x={660} y={78} w={240} h={76} title="Your App" subtitle="C · Rust · Python" tone="violet" />

      {/* Syscall boundary */}
      <Arrow d="M180,154 V196" uid={uid} tone="slate" />
      <Arrow d="M780,154 V196" uid={uid} tone="slate" />
      <rect x={312} y={188} width={336} height={38} rx={19} strokeWidth={1.5} className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" />
      <text x={480} y={212} textAnchor="middle" className="fill-slate-700 text-[11.5px] font-semibold dark:fill-slate-200">
        syscall / trap · read · write · fork
      </text>
      <Arrow d="M480,226 V252" uid={uid} tone="indigo" />

      {/* Kernel space */}
      <rect x={24} y={252} width={912} height={190} rx={20} strokeWidth={1.5} className={TONES.indigo.box} />
      <text x={44} y={280} className="fill-indigo-600 text-[11px] font-semibold tracking-[0.18em] dark:fill-indigo-300">
        KERNEL SPACE · RING 0
      </text>
      <Box x={60} y={300} w={260} h={112} title="Process & Scheduler" subtitle="PCB · CFS · context switch" tone="sky" />
      <Box x={350} y={300} w={260} h={112} title="Virtual Memory" subtitle="page tables · TLB · faults" tone="violet" />
      <Box x={640} y={300} w={260} h={112} title="VFS & Drivers" subtitle="files · inodes · devices" tone="emerald" />

      <Arrow d="M480,442 V470" uid={uid} tone="slate" />

      {/* Hardware */}
      <rect x={24} y={470} width={912} height={70} rx={18} strokeWidth={1.5} className="fill-slate-100 stroke-slate-200 dark:fill-slate-800/60 dark:stroke-slate-700" />
      <text x={44} y={510} className="fill-slate-500 text-[10.5px] font-semibold tracking-[0.18em] dark:fill-slate-400">
        HARDWARE
      </text>
      {[
        { x: 300, label: "CPU" },
        { x: 420, label: "MMU" },
        { x: 540, label: "RAM" },
        { x: 660, label: "NVMe" },
        { x: 780, label: "NIC" },
      ].map((item) => (
        <g key={item.label}>
          <rect x={item.x} y={490} width={100} height={30} rx={15} strokeWidth={1.5} className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" />
          <text x={item.x + 50} y={510} textAnchor="middle" className="fill-slate-700 text-[11px] font-semibold dark:fill-slate-200">
            {item.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Process state machine                                                   */
/* -------------------------------------------------------------------------- */

function ProcessStateMachine() {
  const uid = "proc";
  return (
    <svg viewBox="0 0 960 560" role="img" aria-labelledby="proc-title" className="h-auto w-full">
      <title id="proc-title">Process state machine: new, ready, running, blocked and terminated</title>
      <Defs uid={uid} />

      <Box x={50} y={110} w={150} h={70} title="New" subtitle="created" tone="slate" />
      <Box x={330} y={110} w={170} h={70} title="Ready" subtitle="in run queue" tone="sky" />
      <Box x={650} y={110} w={190} h={70} title="Running" subtitle="on the CPU" tone="emerald" />
      <Box x={330} y={370} w={170} h={70} title="Blocked" subtitle="waiting on I/O" tone="amber" />
      <Box x={650} y={370} w={200} h={70} title="Terminated" subtitle="zombie until reaped" tone="rose" />

      <Arrow d="M200,145 H330" uid={uid} label="admitted" lx={265} ly={133} />
      <Arrow d="M500,145 H650" uid={uid} label="dispatched" lx={575} ly={133} />
      <Arrow d="M745,110 C745,52 415,52 415,110" uid={uid} tone="indigo" label="preempted / time slice expired" lx={580} ly={44} />
      <Arrow d="M700,180 C700,290 560,330 500,370" uid={uid} tone="amber" label="I/O or event wait" lx={644} ly={286} />
      <Arrow d="M415,370 V180" uid={uid} tone="emerald" label="I/O complete" lx={405} ly={280} anchor="end" />
      <Arrow d="M745,180 V370" uid={uid} tone="rose" label="exit()" lx={758} ly={280} anchor="start" />

      <Caption>
        Scheduler decisions and blocking system calls drive every transition.
      </Caption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Virtual to physical translation                                         */
/* -------------------------------------------------------------------------- */

function AddressTranslation() {
  const uid = "addr";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="addr-title" className="h-auto w-full">
      <title id="addr-title">Virtual to physical address translation through the TLB and page table</title>
      <Defs uid={uid} />

      {/* Virtual address */}
      <rect x={40} y={40} width={400} height={130} rx={16} strokeWidth={1.5} className={TONES.indigo.box} />
      <text x={58} y={66} className="fill-indigo-700 text-[11px] font-semibold dark:fill-indigo-200">
        Virtual address
      </text>
      <Box x={58} y={82} w={248} h={66} title="VPN" subtitle="page number" tone="violet" />
      <Box x={318} y={82} w={106} h={66} title="Offset" subtitle="12 bits" tone="sky" />

      {/* Physical address */}
      <Box x={600} y={40} w={320} h={130} title="Physical Frame + Offset" subtitle="frame number · offset" tone="emerald" />

      {/* TLB */}
      <Box x={120} y={250} w={240} h={90} title="TLB" subtitle="cached VPN → PFN" tone="sky" />

      {/* Page table */}
      <Box x={120} y={420} w={240} h={90} title="Page Table" subtitle="valid bit + frame" tone="violet" />

      {/* Disk */}
      <Box x={600} y={420} w={320} h={90} title="Swap / Disk" subtitle="page fault handler" tone="amber" />

      <Arrow d="M182,148 V200 H240 V250" uid={uid} tone="violet" label="VPN" lx={196} ly={194} anchor="end" />
      <Arrow d="M424,112 H600" uid={uid} tone="sky" label="offset passes through" lx={512} ly={102} dashed />
      <Arrow d="M360,285 C480,285 520,130 600,108" uid={uid} tone="emerald" label="TLB hit" lx={468} ly={242} />
      <Arrow d="M240,340 V420" uid={uid} tone="amber" label="miss" lx={252} ly={386} anchor="start" />
      <Arrow d="M360,442 C500,442 520,180 600,128" uid={uid} tone="emerald" label="valid PTE" lx={520} ly={330} />
      <Arrow d="M360,486 H600" uid={uid} tone="rose" label="page fault" lx={480} ly={476} />

      <Caption>
        A TLB hit is one cycle; a miss walks the page table, and a fault asks the kernel to load the page.
      </Caption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. VFS, inode and block layout                                             */
/* -------------------------------------------------------------------------- */

function FileSystemLayout() {
  const uid = "fs";
  return (
    <svg viewBox="0 0 960 560" role="img" aria-labelledby="fs-title" className="h-auto w-full">
      <title id="fs-title">VFS path lookup, inode metadata and data block layout</title>
      <Defs uid={uid} />

      <Box x={40} y={50} w={280} h={80} title="open()" subtitle='"/var/log/syslog"' tone="slate" mono />
      <Box x={380} y={50} w={180} h={80} title="VFS" subtitle="common file API" tone="indigo" />
      <Box x={620} y={50} w={300} h={80} title="Directory entry" subtitle='"syslog" → inode #4821' tone="sky" />

      <Arrow d="M320,90 H380" uid={uid} />
      <Arrow d="M560,90 H620" uid={uid} />
      <Arrow d="M770,130 V168 H640 V200" uid={uid} tone="sky" label="lookup" lx={706} ly={160} />

      {/* Inode card */}
      <rect x={360} y={200} width={280} height={232} rx={16} strokeWidth={1.5} className={TONES.violet.box} />
      <text x={380} y={232} className="fill-violet-950 text-[14px] font-semibold dark:fill-violet-100">
        Inode #4821
      </text>
      <text x={380} y={252} className="fill-violet-600/80 text-[10.5px] font-medium dark:fill-violet-300/80">
        mode · uid · size · timestamps
      </text>
      <line x1={380} y1={268} x2={620} y2={268} strokeWidth={1} className="stroke-violet-200 dark:stroke-violet-400/30" />
      {[
        "direct[0]  → block 104",
        "direct[1]  → block 118",
        "indirect   → block 209",
        "double indirect → …",
      ].map((row, index) => (
        <text
          key={row}
          x={380}
          y={296 + index * 28}
          className="fill-violet-800 font-mono text-[11px] dark:fill-violet-200"
        >
          {row}
        </text>
      ))}

      <Box x={720} y={200} w={200} h={70} title="Block 104" subtitle="file data" tone="emerald" />
      <Box x={720} y={290} w={200} h={70} title="Block 118" subtitle="file data" tone="emerald" />
      <Box x={720} y={380} w={200} h={70} title="Indirect 209" subtitle="pointer block" tone="amber" />

      <Arrow d="M640,235 H720" uid={uid} tone="emerald" label="direct" lx={680} ly={225} />
      <Arrow d="M640,325 H720" uid={uid} tone="emerald" label="direct" lx={680} ly={315} />
      <Arrow d="M640,415 H720" uid={uid} tone="amber" label="indirect" lx={680} ly={405} />

      <Caption>
        The VFS resolves path → dentry → inode, then maps file offsets to data blocks.
      </Caption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Deadlock cycle                                                          */
/* -------------------------------------------------------------------------- */

function DeadlockCycle() {
  const uid = "dl";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="dl-title" className="h-auto w-full">
      <title id="dl-title">Deadlock cycle between two threads and two mutexes</title>
      <Defs uid={uid} />

      <Box x={70} y={110} w={210} h={90} title="Thread A" subtitle="holds M1 · wants M2" tone="indigo" />
      <Box x={560} y={110} w={210} h={90} title="Mutex M1" subtitle="locked by Thread A" tone="sky" />
      <Box x={70} y={350} w={210} h={90} title="Mutex M2" subtitle="locked by Thread B" tone="sky" />
      <Box x={560} y={350} w={210} h={90} title="Thread B" subtitle="holds M2 · wants M1" tone="indigo" />

      <Arrow d="M280,155 H560" uid={uid} tone="indigo" label="holds" lx={420} ly={143} />
      <Arrow d="M665,350 V200" uid={uid} tone="rose" label="waits for" lx={678} ly={280} anchor="start" />
      <Arrow d="M560,395 H280" uid={uid} tone="indigo" label="holds" lx={420} ly={383} />
      <Arrow d="M175,200 V350" uid={uid} tone="rose" label="waits for" lx={188} ly={280} anchor="start" />

      <rect x={375} y={245} width={170} height={44} rx={22} strokeWidth={1.5} className={TONES.rose.box} />
      <text x={460} y={272} textAnchor="middle" className="fill-rose-700 text-[11.5px] font-semibold dark:fill-rose-300">
        circular wait
      </text>

      <rect x={120} y={492} width={720} height={52} rx={14} strokeWidth={1.5} className={TONES.emerald.box} />
      <text x={480} y={523} textAnchor="middle" className="fill-emerald-800 text-[11.5px] font-medium dark:fill-emerald-200">
        Fix: always acquire locks in one global order (M1 → M2), or use try-lock with backoff.
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Kernel network stack and isolation                                      */
/* -------------------------------------------------------------------------- */

function NetworkStack() {
  const uid = "net";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="net-title" className="h-auto w-full">
      <title id="net-title">Kernel network stack and container isolation boundaries</title>
      <Defs uid={uid} />

      <Box x={30} y={60} w={160} h={90} title="Application" subtitle="send(fd, buf, len)" tone="indigo" />
      <Box x={215} y={60} w={160} h={90} title="Socket" subtitle="sk_buff queue" tone="sky" />
      <Box x={400} y={60} w={160} h={90} title="TCP / UDP" subtitle="segments" tone="violet" />
      <Box x={585} y={60} w={160} h={90} title="IP layer" subtitle="IPv4 / IPv6" tone="amber" />
      <Box x={770} y={60} w={160} h={90} title="NIC driver" subtitle="DMA + IRQ" tone="emerald" />

      <Arrow d="M190,105 H215" uid={uid} />
      <Arrow d="M375,105 H400" uid={uid} />
      <Arrow d="M560,105 H585" uid={uid} />
      <Arrow d="M745,105 H770" uid={uid} />

      <Box x={770} y={210} w={160} h={70} title="Wire / Internet" subtitle="packets out" tone="slate" />
      <Arrow d="M830,150 V210" uid={uid} tone="emerald" label="TX" lx={816} ly={186} anchor="end" />
      <Arrow d="M870,210 V150" uid={uid} tone="sky" label="RX" lx={884} ly={186} anchor="start" dashed />

      {/* Isolation panel */}
      <rect x={30} y={330} width={900} height={180} rx={18} strokeWidth={1.5} className="fill-slate-50 stroke-slate-200 dark:fill-slate-900/60 dark:stroke-slate-700" />
      <text x={50} y={360} className="fill-slate-700 text-[12px] font-semibold tracking-[0.04em] dark:fill-slate-200">
        Container isolation
      </text>
      <Box x={50} y={382} w={270} h={100} title="Network namespace" subtitle="veth ↔ bridge · own routes" tone="sky" />
      <Box x={345} y={382} w={270} h={100} title="Mount / PID / User" subtitle="what the process can see" tone="violet" />
      <Box x={640} y={382} w={270} h={100} title="Cgroups v2" subtitle="CPU · memory · I/O quotas" tone="emerald" />

      <Caption>
        Namespaces isolate what a process can see; cgroups limit what it can use.
      </Caption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Registry                                                                   */
/* -------------------------------------------------------------------------- */

const DIAGRAMS: Record<
  DiagramKey,
  { title: string; subtitle: string; render: () => ReactNode }
> = {
  system: {
    title: "System architecture",
    subtitle: "How user space, the kernel, and the hardware fit together.",
    render: () => <SystemArchitecture />,
  },
  process: {
    title: "Process state machine",
    subtitle: "Every state a process moves through, and what triggers each transition.",
    render: () => <ProcessStateMachine />,
  },
  memory: {
    title: "Virtual-to-physical translation",
    subtitle: "How a virtual address becomes a physical frame via the TLB and page table.",
    render: () => <AddressTranslation />,
  },
  filesystem: {
    title: "VFS, inode and block layout",
    subtitle: "How a path resolves to an inode, and how the inode points at data blocks.",
    render: () => <FileSystemLayout />,
  },
  deadlock: {
    title: "Deadlock cycle",
    subtitle: "Two threads, two mutexes, and the circular wait that freezes both.",
    render: () => <DeadlockCycle />,
  },
  network: {
    title: "Kernel network stack & isolation",
    subtitle: "From send() to the wire, plus the namespaces and cgroups around it.",
    render: () => <NetworkStack />,
  },
};

export function LessonDiagram({ slug }: { slug: string }) {
  const key = getLessonDiagramKey(slug);
  const [expanded, setExpanded] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const diagram = key ? DIAGRAMS[key] : null;

  useEffect(() => {
    if (!expanded) return;
    const returnFocusTo = expandButtonRef.current;
    closeButtonRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      returnFocusTo?.focus();
    };
  }, [expanded]);

  if (!diagram) return null;

  return (
    <section
      data-lesson-diagram
      className="rounded-2xl border border-border/70 bg-card p-4 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.35)] sm:p-5 lg:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
            Architecture diagram
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight">
            {diagram.title}
          </h3>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {diagram.subtitle}
          </p>
        </div>
        <button
          ref={expandButtonRef}
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border/70 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Maximize2 className="size-3.5" />
          Expand
        </button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-border/60 bg-slate-50/80 p-2 dark:bg-slate-950/40 sm:p-4">
        <div className="min-w-[680px]">
          {expanded ? null : diagram.render()}
        </div>
      </div>

      <p className="mt-2 text-right text-[10.5px] text-muted-foreground sm:hidden">
        Swipe the diagram sideways, or tap Expand.
      </p>

      {expanded ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${diagram.title} diagram`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setExpanded(false)}
        >
          <div
            ref={dialogRef}
            className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-card shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Architecture diagram
                </p>
                <h3 className="truncate text-base font-semibold tracking-tight">
                  {diagram.title}
                </h3>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close diagram"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="overflow-auto bg-slate-50/80 p-4 dark:bg-slate-950/40 sm:p-6">
              <div className="min-w-[820px]">{diagram.render()}</div>
            </div>
            <p className="border-t border-border/60 px-4 py-2 text-center text-[10.5px] text-muted-foreground sm:hidden">
              Swipe sideways to pan the diagram.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
