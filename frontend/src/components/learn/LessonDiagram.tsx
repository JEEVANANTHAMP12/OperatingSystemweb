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

const ARROW_COLORS: Record<Tone, string> = {
  slate: "var(--muted-foreground)",
  indigo: "var(--primary)",
  sky: "var(--chart-3)",
  emerald: "var(--chart-1)",
  amber: "var(--chart-2)",
  rose: "var(--destructive)",
  violet: "var(--chart-4)",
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

/* -------------------------------------------------------------------------- */
/* 1. System architecture                                                     */
/* -------------------------------------------------------------------------- */

function SystemArchitecture() {
  const uid = "sys";
  return (
    <svg viewBox="0 0 960 620" role="img" aria-labelledby="sys-title" className="h-auto w-full font-sans">
      <title id="sys-title">Operating System Architecture: User Space (Ring 3), Kernel Space (Ring 0), and Hardware Bus</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="sys-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Subtle engineering drafting grid */}
      <rect x={0} y={0} width={960} height={620} rx={8} fill="url(#sys-grid)" className="text-slate-500" />

      {/* ─── LAYER 1: USER SPACE (RING 3) ─── */}
      <rect x={28} y={22} width={904} height={162} rx={8} strokeWidth={1.5} className="fill-slate-50/70 stroke-slate-300 dark:fill-slate-900/60 dark:stroke-slate-700" />
      <rect x={28} y={22} width={16} height={162} rx={4} className="fill-slate-700 dark:fill-slate-600" />
      <text
        x={36}
        y={103}
        textAnchor="middle"
        transform="rotate(-90 36 103)"
        className="fill-white font-mono text-[9.5px] font-bold tracking-[0.2em]"
      >
        RING 3 · USER
      </text>

      <text x={62} y={44} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.12em] dark:fill-slate-400">
        01 / USER SPACE — RESTRICTED VIRTUAL ADDRESS SPACE (MODE BIT = 1)
      </text>

      {/* User processes */}
      {[
        { x: 62, title: "Shell (bash / zsh)", sub: "CLI · fork() + exec()" },
        { x: 266, title: "Web Browser", sub: "multi-process sandbox" },
        { x: 470, title: "Compiler / Editor", sub: "gcc · vim · build tools" },
        { x: 674, title: "User Program", sub: "C / Rust binary" },
      ].map((p) => (
        <g key={p.title}>
          <rect x={p.x} y={56} width={186} height={54} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={p.x} y1={56} x2={p.x + 186} y2={56} strokeWidth={3} className="stroke-slate-700 dark:stroke-slate-400" />
          <text x={p.x + 93} y={79} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">
            {p.title}
          </text>
          <text x={p.x + 93} y={97} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {p.sub}
          </text>
        </g>
      ))}

      {/* Standard library wrapper strip */}
      <rect x={62} y={128} width={798} height={38} rx={5} strokeWidth={1.5} className="fill-white stroke-emerald-600/60 dark:fill-slate-900 dark:stroke-emerald-500/50" />
      <text x={461} y={144} textAnchor="middle" className="fill-emerald-800 text-[11px] font-bold dark:fill-emerald-300">
        Standard C Library / POSIX API  (glibc · musl · Win32)
      </text>
      <text x={461} y={158} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">
        printf() → write()   ·   fopen() → openat()   ·   malloc() → mmap() / brk()   ·   pthread_create() → clone()
      </text>

      {/* Process -> libc arrows */}
      {[155, 359, 563, 767].map((cx) => (
        <line key={cx} x1={cx} y1={110} x2={cx} y2={127} strokeWidth={1.3} className="stroke-slate-500" markerEnd={`url(#${uid}-slate)`} />
      ))}

      {/* ─── HARDWARE PRIVILEGE BOUNDARY ─── */}
      <line x1={28} y1={214} x2={932} y2={214} strokeWidth={2} strokeDasharray="7 5" className="stroke-rose-600 dark:stroke-rose-400" />
      <rect x={228} y={197} width={384} height={34} rx={4} strokeWidth={1.5} className="fill-rose-50 stroke-rose-500 dark:fill-rose-950 dark:stroke-rose-400" />
      <text x={420} y={211} textAnchor="middle" className="fill-rose-900 font-mono text-[10px] font-bold dark:fill-rose-200">
        SYSCALL / TRAP GATE  (rax = nr, syscall → sysret)
      </text>
      <text x={420} y={224} textAnchor="middle" className="fill-rose-700 font-mono text-[8.8px] dark:fill-rose-300">
        CPU switches privilege: Ring 3 (mode 1) ⇄ Ring 0 (mode 0)
      </text>

      {/* Syscall arrows across gate */}
      <line x1={380} y1={166} x2={380} y2={196} strokeWidth={1.8} className="stroke-slate-700 dark:stroke-slate-300" markerEnd={`url(#${uid}-slate)`} />
      <line x1={460} y1={196} x2={460} y2={166} strokeWidth={1.8} className="stroke-slate-700 dark:stroke-slate-300" markerEnd={`url(#${uid}-slate)`} />
      <line x1={420} y1={231} x2={420} y2={246} strokeWidth={1.8} className="stroke-rose-600 dark:stroke-rose-400" markerEnd={`url(#${uid}-rose)`} />

      {/* Right-side hardware interrupt badge on boundary */}
      <rect x={674} y={199} width={186} height={30} rx={4} strokeWidth={1.4} className="fill-amber-50 stroke-amber-500 dark:fill-amber-950 dark:stroke-amber-400" />
      <text x={767} y={218} textAnchor="middle" className="fill-amber-900 font-mono text-[9.5px] font-bold dark:fill-amber-200">
        IRQ / Timer / Page Fault ↑
      </text>

      {/* ─── LAYER 2: KERNEL SPACE (RING 0) ─── */}
      <rect x={28} y={248} width={904} height={192} rx={8} strokeWidth={1.5} className="fill-emerald-50/40 stroke-emerald-600/50 dark:fill-emerald-950/20 dark:stroke-emerald-500/40" />
      <rect x={28} y={248} width={16} height={192} rx={4} className="fill-emerald-700 dark:fill-emerald-600" />
      <text
        x={36}
        y={344}
        textAnchor="middle"
        transform="rotate(-90 36 344)"
        className="fill-white font-mono text-[9.5px] font-bold tracking-[0.2em]"
      >
        RING 0 · KERNEL
      </text>

      <text x={62} y={270} className="fill-emerald-900 font-mono text-[10px] font-bold tracking-[0.12em] dark:fill-emerald-300">
        02 / KERNEL SPACE — FULL HARDWARE PRIVILEGE (MODE BIT = 0)
      </text>

      {/* 4 Core Kernel Subsystems */}
      {[
        {
          x: 62,
          title: "Process & Scheduler",
          items: ["PCB / task_struct", "Ready & Wait Queues", "CFS / RR Scheduling", "Context Switch"],
        },
        {
          x: 266,
          title: "Memory Manager",
          items: ["Virtual Address Space", "Multi-level Page Tables", "Page-Fault Handler", "Slab & Frame Allocator"],
        },
        {
          x: 470,
          title: "VFS & File Systems",
          items: ["Unified open/read/write", "Inodes & Dentry Cache", "ext4 / NTFS / tmpfs", "Write-Ahead Journal"],
        },
        {
          x: 674,
          title: "I/O & Device Drivers",
          items: ["Block / Char / Net API", "Interrupt Handlers (IRQ)", "I/O Request Scheduler", "DMA Buffer Rings"],
        },
      ].map((sub) => (
        <g key={sub.title}>
          <rect x={sub.x} y={284} width={186} height={122} rx={5} strokeWidth={1.5} className="fill-white stroke-emerald-700/45 dark:fill-slate-900 dark:stroke-emerald-500/40" />
          <rect x={sub.x} y={284} width={186} height={28} rx={4} className="fill-emerald-700/12 dark:fill-emerald-500/15" />
          <text x={sub.x + 93} y={302} textAnchor="middle" className="fill-emerald-950 text-[11.5px] font-bold dark:fill-emerald-200">
            {sub.title}
          </text>
          {sub.items.map((line, i) => (
            <text key={line} x={sub.x + 14} y={331 + i * 20} className="fill-slate-600 font-mono text-[9.6px] dark:fill-slate-300">
              • {line}
            </text>
          ))}
        </g>
      ))}

      {/* Internal kernel coordination arrows */}
      <line x1={248} y1={345} x2={265} y2={345} strokeWidth={1.3} strokeDasharray="3 3" className="stroke-emerald-700 dark:stroke-emerald-400" markerEnd={`url(#${uid}-emerald)`} />
      <line x1={470} y1={345} x2={453} y2={345} strokeWidth={1.3} strokeDasharray="3 3" className="stroke-emerald-700 dark:stroke-emerald-400" markerEnd={`url(#${uid}-emerald)`} />
      <line x1={656} y1={345} x2={673} y2={345} strokeWidth={1.3} strokeDasharray="3 3" className="stroke-emerald-700 dark:stroke-emerald-400" markerEnd={`url(#${uid}-emerald)`} />

      <text x={461} y={426} textAnchor="middle" className="fill-emerald-900/75 font-mono text-[9px] font-semibold dark:fill-emerald-300/80">
        Hardware Abstraction Layer (HAL) · Register / MMIO Interface · Trap Vector Table
      </text>

      {/* Kernel <-> Hardware arrows */}
      <line x1={155} y1={440} x2={155} y2={468} strokeWidth={1.6} className="stroke-slate-600 dark:stroke-slate-400" markerEnd={`url(#${uid}-slate)`} />
      <line x1={359} y1={440} x2={359} y2={468} strokeWidth={1.6} className="stroke-slate-600 dark:stroke-slate-400" markerEnd={`url(#${uid}-slate)`} />
      <line x1={563} y1={440} x2={563} y2={468} strokeWidth={1.6} className="stroke-slate-600 dark:stroke-slate-400" markerEnd={`url(#${uid}-slate)`} />
      <line x1={767} y1={468} x2={767} y2={440} strokeWidth={1.6} strokeDasharray="4 3" className="stroke-amber-600 dark:stroke-amber-400" markerEnd={`url(#${uid}-amber)`} />
      <text x={780} y={458} className="fill-amber-700 font-mono text-[8.5px] font-bold dark:fill-amber-300">
        IRQ / DMA
      </text>

      {/* ─── LAYER 3: HARDWARE & SYSTEM BUS ─── */}
      <rect x={28} y={470} width={904} height={114} rx={8} strokeWidth={1.5} className="fill-slate-100 stroke-slate-400 dark:fill-slate-800/70 dark:stroke-slate-600" />
      <rect x={28} y={470} width={16} height={114} rx={4} className="fill-slate-500 dark:fill-slate-600" />
      <text
        x={36}
        y={527}
        textAnchor="middle"
        transform="rotate(-90 36 527)"
        className="fill-white font-mono text-[9px] font-bold tracking-[0.2em]"
      >
        HARDWARE
      </text>

      {/* System Bus Bar */}
      <rect x={62} y={550} width={798} height={20} rx={3} className="fill-slate-800 dark:fill-slate-950" />
      <text x={461} y={563.5} textAnchor="middle" className="fill-slate-100 font-mono text-[9px] font-bold tracking-[0.2em]">
        SYSTEM BUS  (ADDRESS  ·  DATA  ·  CONTROL  ·  PCIe)
      </text>

      {/* Hardware Units */}
      {[
        { x: 62, title: "CPU Core(s)", sub: "ALU · Regs · L1/L2" },
        { x: 228, title: "MMU + TLB", sub: "Virt → Phys lookup" },
        { x: 394, title: "Main Memory", sub: "DRAM / Page Frames" },
        { x: 560, title: "NVMe / SSD", sub: "Blocks · Controller" },
        { x: 726, title: "NIC / Periph", sub: "Network · USB · IRQ" },
      ].map((hw) => (
        <g key={hw.title}>
          <rect x={hw.x} y={488} width={134} height={46} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-500 dark:fill-slate-900 dark:stroke-slate-500" />
          <text x={hw.x + 67} y={508} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">
            {hw.title}
          </text>
          <text x={hw.x + 67} y={524} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">
            {hw.sub}
          </text>
          <line x1={hw.x + 67} y1={534} x2={hw.x + 67} y2={550} strokeWidth={2.2} className="stroke-slate-700 dark:stroke-slate-300" />
        </g>
      ))}

      {/* DMA path highlight between NVMe and DRAM */}
      <path d="M627,488 V480 H461 V488" fill="none" strokeWidth={1.4} strokeDasharray="4 3" className="stroke-amber-600 dark:stroke-amber-400" />
      <text x={544} y={478} textAnchor="middle" className="fill-amber-700 font-mono text-[8px] font-bold dark:fill-amber-300">
        DIRECT DMA
      </text>

      {/* Bottom Legend */}
      <g transform="translate(28, 598)">
        <line x1={0} y1={6} x2={24} y2={6} strokeWidth={1.8} className="stroke-slate-600 dark:stroke-slate-400" />
        <text x={30} y={9.5} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-400">Control / data path</text>

        <line x1={170} y1={6} x2={194} y2={6} strokeWidth={1.8} strokeDasharray="4 3" className="stroke-rose-600 dark:stroke-rose-400" />
        <text x={200} y={9.5} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-400">Privilege boundary</text>

        <line x1={350} y1={6} x2={374} y2={6} strokeWidth={1.8} strokeDasharray="4 3" className="stroke-amber-600 dark:stroke-amber-400" />
        <text x={380} y={9.5} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-400">Async IRQ / DMA</text>

        <line x1={510} y1={6} x2={534} y2={6} strokeWidth={1.8} strokeDasharray="3 3" className="stroke-emerald-700 dark:stroke-emerald-400" />
        <text x={540} y={9.5} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-400">Internal kernel IPC</text>

        <text x={904} y={9.5} textAnchor="end" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">
          Ref: x86-64 Dual-Mode Architecture
        </text>
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Process state machine                                                   */
/* -------------------------------------------------------------------------- */

function ProcessStateMachine() {
  const uid = "proc";
  return (
    <svg viewBox="0 0 960 560" role="img" aria-labelledby="proc-title" className="h-auto w-full font-sans">
      <title id="proc-title">5-State Process Lifecycle and Scheduler Queue Transitions</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="proc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={960} height={560} rx={8} fill="url(#proc-grid)" className="text-slate-500" />

      <text x={36} y={34} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400">
        PROCESS LIFECYCLE · 5-STATE TRANSITION DIAGRAM (TASK_STRUCT)
      </text>

      {/* State Nodes */}
      {[
        { x: 46, y: 120, w: 158, h: 78, code: "TASK_NEW", title: "New", sub: "fork() / PCB alloc", bar: "stroke-slate-500", titleCls: "fill-slate-900 dark:fill-slate-100" },
        { x: 296, y: 120, w: 186, h: 78, code: "TASK_READY", title: "Ready", sub: "in scheduler run queue", bar: "stroke-sky-600", titleCls: "fill-sky-900 dark:fill-sky-200" },
        { x: 586, y: 120, w: 206, h: 78, code: "TASK_RUNNING", title: "Running", sub: "executing on CPU core", bar: "stroke-emerald-600", titleCls: "fill-emerald-900 dark:fill-emerald-200" },
        { x: 296, y: 348, w: 186, h: 78, code: "TASK_BLOCKED", title: "Waiting / Blocked", sub: "sleep queue (I/O · lock)", bar: "stroke-amber-600", titleCls: "fill-amber-900 dark:fill-amber-200" },
        { x: 586, y: 348, w: 206, h: 78, code: "EXIT_ZOMBIE", title: "Terminated", sub: "awaiting parent wait()", bar: "stroke-rose-600", titleCls: "fill-rose-900 dark:fill-rose-200" },
      ].map((st) => (
        <g key={st.code}>
          <rect x={st.x} y={st.y} width={st.w} height={st.h} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={st.x} y1={st.y} x2={st.x + st.w} y2={st.y} strokeWidth={4} className={st.bar} />
          <text x={st.x + st.w / 2} y={st.y + 22} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px] font-bold tracking-[0.12em] dark:fill-slate-400">
            {st.code}
          </text>
          <text x={st.x + st.w / 2} y={st.y + 44} textAnchor="middle" className={cn("text-[14px] font-bold", st.titleCls)}>
            {st.title}
          </text>
          <text x={st.x + st.w / 2} y={st.y + 62} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {st.sub}
          </text>
        </g>
      ))}

      {/* PCB side strip */}
      <rect x={826} y={120} width={108} height={306} rx={5} strokeWidth={1.4} strokeDasharray="4 3" className="fill-slate-50 stroke-slate-400 dark:fill-slate-900/70 dark:stroke-slate-600" />
      <text x={880} y={142} textAnchor="middle" className="fill-slate-700 font-mono text-[10px] font-bold dark:fill-slate-200">
        PCB FIELDS
      </text>
      <line x1={838} y1={150} x2={922} y2={150} strokeWidth={1} className="stroke-slate-300 dark:stroke-slate-700" />
      {["pid / ppid", "state", "pc / rip", "registers", "cr3 (pgtbl)", "fd_table[]", "priority", "cpu_time", "signals"].map((f, i) => (
        <text key={f} x={838} y={174 + i * 26} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-400">
          {f}
        </text>
      ))}

      {/* Transitions */}
      <Arrow d="M204,159 H294" uid={uid} tone="slate" label="admitted" lx={249} ly={148} />
      <Arrow d="M482,159 H584" uid={uid} tone="sky" label="dispatched" lx={533} ly={148} />
      <Arrow d="M689,120 V74 H389 V118" uid={uid} tone="indigo" label="timer IRQ / preempted (time slice expired)" lx={539} ly={64} />
      <Arrow d="M636,198 V276 H424 V346" uid={uid} tone="amber" label="blocking syscall / I/O wait" lx={530} ly={266} />
      <Arrow d="M352,348 V200" uid={uid} tone="emerald" label="I/O complete (IRQ)" lx={342} ly={280} anchor="end" />
      <Arrow d="M689,198 V346" uid={uid} tone="rose" label="exit() / SIGKILL" lx={702} ly={280} anchor="start" />

      {/* Context switch callout bar */}
      <rect x={46} y={468} width={888} height={46} rx={5} strokeWidth={1.4} className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700" />
      <text x={66} y={488} className="fill-slate-800 font-mono text-[10px] font-bold dark:fill-slate-200">
        CONTEXT SWITCH COST:
      </text>
      <text x={222} y={488} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400">
        Save old regs/PC → PCB[A]   |   Switch CR3 (page table)   |   Load new regs/PC ← PCB[B]   |   Refill TLB &amp; L1/L2 caches
      </text>
      <text x={66} y={504} className="fill-slate-500 font-mono text-[9px] dark:fill-slate-500">
        Note: Ready → Terminated and Blocked → Terminated are rare (e.g. kill -9). Terminated remains a zombie until parent reaps via wait().
      </text>
      <text x={480} y={542} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">
        Ref: Linux scheduler state transitions (task_struct)
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Virtual to physical translation                                         */
/* -------------------------------------------------------------------------- */

function AddressTranslation() {
  const uid = "addr";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="addr-title" className="h-auto w-full font-sans">
      <title id="addr-title">Virtual to Physical Address Translation via MMU, TLB, and Page Table</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="addr-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={960} height={580} rx={8} fill="url(#addr-grid)" className="text-slate-500" />

      <text x={36} y={34} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400">
        MEMORY TRANSLATION · VIRTUAL ADDRESS (32-BIT) → PHYSICAL RAM (4 KB PAGES)
      </text>

      {/* Virtual address bit layout */}
      <rect x={40} y={52} width={380} height={96} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={56} y={72} className="fill-slate-700 font-mono text-[9.5px] font-bold dark:fill-slate-300">
        VIRTUAL ADDRESS (CPU)
      </text>
      <rect x={56} y={82} width={224} height={46} rx={3} strokeWidth={1.5} className="fill-violet-50 stroke-violet-500 dark:fill-violet-950/50 dark:stroke-violet-400" />
      <text x={168} y={102} textAnchor="middle" className="fill-violet-900 font-mono text-[11px] font-bold dark:fill-violet-200">
        VPN (20 bits)
      </text>
      <text x={168} y={118} textAnchor="middle" className="fill-violet-700 font-mono text-[8.5px] dark:fill-violet-300">
        bits [31:12] · 1M pages
      </text>
      <rect x={286} y={82} width={118} height={46} rx={3} strokeWidth={1.5} className="fill-sky-50 stroke-sky-500 dark:fill-sky-950/50 dark:stroke-sky-400" />
      <text x={345} y={102} textAnchor="middle" className="fill-sky-900 font-mono text-[11px] font-bold dark:fill-sky-200">
        Offset (12b)
      </text>
      <text x={345} y={118} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] dark:fill-sky-300">
        bits [11:0] · 4 KB
      </text>

      {/* Physical address bit layout */}
      <rect x={556} y={52} width={364} height={96} rx={5} strokeWidth={1.5} className="fill-white stroke-emerald-600 dark:fill-slate-900 dark:stroke-emerald-500" />
      <text x={572} y={72} className="fill-emerald-800 font-mono text-[9.5px] font-bold dark:fill-emerald-300">
        PHYSICAL ADDRESS (RAM BUS)
      </text>
      <rect x={572} y={82} width={210} height={46} rx={3} strokeWidth={1.5} className="fill-emerald-50 stroke-emerald-600 dark:fill-emerald-950/50 dark:stroke-emerald-400" />
      <text x={677} y={102} textAnchor="middle" className="fill-emerald-900 font-mono text-[11px] font-bold dark:fill-emerald-200">
        PFN (Frame #)
      </text>
      <text x={677} y={118} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.5px] dark:fill-emerald-300">
        from TLB / PTE
      </text>
      <rect x={788} y={82} width={116} height={46} rx={3} strokeWidth={1.5} className="fill-sky-50 stroke-sky-500 dark:fill-sky-950/50 dark:stroke-sky-400" />
      <text x={846} y={102} textAnchor="middle" className="fill-sky-900 font-mono text-[11px] font-bold dark:fill-sky-200">
        Offset (12b)
      </text>
      <text x={846} y={118} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] dark:fill-sky-300">
        unchanged
      </text>

      {/* Offset pass-through dashed line */}
      <path d="M345,128 V176 H846 V130" fill="none" strokeWidth={1.5} strokeDasharray="5 4" className="stroke-sky-600 dark:stroke-sky-400" markerEnd={`url(#${uid}-sky)`} />
      <text x={595} y={169} textAnchor="middle" className="fill-sky-700 font-mono text-[9px] font-bold dark:fill-sky-300">
        offset passes straight through (no translation needed)
      </text>

      {/* TLB associative cache */}
      <rect x={56} y={224} width={284} height={116} rx={5} strokeWidth={1.5} className="fill-white stroke-sky-600 dark:fill-slate-900 dark:stroke-sky-400" />
      <rect x={56} y={224} width={284} height={26} rx={4} className="fill-sky-600/12 dark:fill-sky-500/15" />
      <text x={198} y={241} textAnchor="middle" className="fill-sky-900 font-mono text-[10.5px] font-bold dark:fill-sky-200">
        TLB (Hardware Associative Cache)
      </text>
      <text x={72} y={268} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">VPN      | PFN      | V | RWX | ASID</text>
      <line x1={68} y1={274} x2={328} y2={274} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-700" />
      <text x={72} y={292} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x00401  | 0x1A20F  | 1 | R-X | 0x07</text>
      <text x={72} y={310} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x7FFFE  | 0x08B11  | 1 | RW- | 0x07</text>
      <text x={72} y={328} className="fill-slate-500 font-mono text-[8.8px] dark:fill-slate-400">~1 ns lookup · 95–99% hit rate</text>

      {/* Page Table in RAM */}
      <rect x={56} y={394} width={284} height={116} rx={5} strokeWidth={1.5} className="fill-white stroke-violet-600 dark:fill-slate-900 dark:stroke-violet-400" />
      <rect x={56} y={394} width={284} height={26} rx={4} className="fill-violet-600/12 dark:fill-violet-500/15" />
      <text x={198} y={411} textAnchor="middle" className="fill-violet-900 font-mono text-[10.5px] font-bold dark:fill-violet-200">
        Page Table in RAM (CR3 Base)
      </text>
      <text x={72} y={438} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">INDEX | PFN      | P | W | U | D</text>
      <line x1={68} y1={444} x2={328} y2={444} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-700" />
      <text x={72} y={462} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x001 | 0x03402  | 1 | 1 | 1 | 0</text>
      <text x={72} y={480} className="fill-rose-700 font-mono text-[9.5px] font-bold dark:fill-rose-300">0x002 | (swap)   | 0 | - | - | -  ← FAULT</text>
      <text x={72} y={498} className="fill-slate-500 font-mono text-[8.8px] dark:fill-slate-400">P=Present, W=Write, U=User, D=Dirty</text>

      {/* Swap / Page Fault Handler */}
      <rect x={556} y={394} width={364} height={116} rx={5} strokeWidth={1.5} className="fill-white stroke-amber-600 dark:fill-slate-900 dark:stroke-amber-400" />
      <rect x={556} y={394} width={364} height={26} rx={4} className="fill-amber-600/12 dark:fill-amber-500/15" />
      <text x={738} y={411} textAnchor="middle" className="fill-amber-900 font-mono text-[10.5px] font-bold dark:fill-amber-200">
        OS Page-Fault Handler + Swap / NVMe
      </text>
      {["1. Trap to Ring 0 (faulting addr in CR2)", "2. Allocate free RAM frame (or evict LRU)", "3. DMA page from disk/swap → frame", "4. Set P=1, update PTE & TLB, retry instr"].map((s, i) => (
        <text key={s} x={574} y={441 + i * 18} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">
          {s}
        </text>
      ))}

      {/* Arrows */}
      <Arrow d="M168,128 V222" uid={uid} tone="violet" label="lookup VPN" lx={158} ly={190} anchor="end" />
      <Arrow d="M340,278 H677 V130" uid={uid} tone="emerald" label="TLB HIT → fast PFN" lx={508} ly={268} />
      <Arrow d="M198,340 V392" uid={uid} tone="amber" label="TLB MISS (walk table)" lx={210} ly={370} anchor="start" />
      <Arrow d="M340,422 H478 V300 H656 V130" uid={uid} tone="emerald" label="P=1 (valid PTE)" lx={478} ly={326} dashed />
      <Arrow d="M340,478 H554" uid={uid} tone="rose" label="P=0 → PAGE FAULT" lx={447} ly={468} />

      {/* Bottom EAT formula */}
      <text x={480} y={548} textAnchor="middle" className="fill-slate-600 font-mono text-[10px] font-semibold dark:fill-slate-400">
        EAT = α·(t_TLB + t_RAM) + (1 - α)·(t_TLB + 2·t_RAM)   ·   page faults add ms-scale latency
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. VFS, inode and block layout                                             */
/* -------------------------------------------------------------------------- */

function FileSystemLayout() {
  const uid = "fs";
  return (
    <svg viewBox="0 0 960 560" role="img" aria-labelledby="fs-title" className="h-auto w-full font-sans">
      <title id="fs-title">VFS Path Resolution, Directory Entry, Inode Metadata and Block Pointers</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="fs-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={960} height={560} rx={8} fill="url(#fs-grid)" className="text-slate-500" />

      <text x={36} y={34} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400">
        FILE SYSTEM INTERNALS · PATH → DENTRY → INODE → 4 KB DATA BLOCKS (EXT4-STYLE)
      </text>

      {/* Top row: syscall -> VFS -> dentry */}
      {[
        { x: 40, w: 256, title: 'open("/var/log/syslog")', sub: "user syscall returns fd = 3", bar: "stroke-slate-600" },
        { x: 344, w: 210, title: "VFS Layer", sub: "file_ops · superblock", bar: "stroke-emerald-600" },
        { x: 602, w: 318, title: "Directory Entry (dentry)", sub: '"syslog"  →  inode #4821', bar: "stroke-sky-600" },
      ].map((b) => (
        <g key={b.title}>
          <rect x={b.x} y={56} width={b.w} height={70} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={b.x} y1={56} x2={b.x + b.w} y2={56} strokeWidth={4} className={b.bar} />
          <text x={b.x + b.w / 2} y={86} textAnchor="middle" className="fill-slate-900 font-mono text-[11.5px] font-bold dark:fill-slate-100">
            {b.title}
          </text>
          <text x={b.x + b.w / 2} y={108} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {b.sub}
          </text>
        </g>
      ))}
      <Arrow d="M296,91 H342" uid={uid} tone="slate" />
      <Arrow d="M554,91 H600" uid={uid} tone="sky" />

      {/* On-disk Superblock & Bitmap strip */}
      <rect x={40} y={176} width={256} height={290} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={40} y={176} width={256} height={28} rx={4} className="fill-slate-700/10 dark:fill-slate-700/40" />
      <text x={168} y={194} textAnchor="middle" className="fill-slate-800 font-mono text-[10px] font-bold dark:fill-slate-200">
        DISK LAYOUT (PARTITION)
      </text>
      {[
        { y: 218, h: 42, lbl: "Superblock", sub: "magic · block size · totals" },
        { y: 270, h: 42, lbl: "Inode Bitmap", sub: "1 bit per inode (free/used)" },
        { y: 322, h: 42, lbl: "Block Bitmap", sub: "1 bit per 4 KB data block" },
        { y: 374, h: 40, lbl: "Inode Table", sub: "fixed-size inode records" },
        { y: 424, h: 30, lbl: "Journal (WAL)", sub: "crash recovery log" },
      ].map((seg) => (
        <g key={seg.lbl}>
          <rect x={56} y={seg.y} width={224} height={seg.h} rx={3} strokeWidth={1.2} className="fill-slate-50 stroke-slate-300 dark:fill-slate-800/70 dark:stroke-slate-600" />
          <text x={68} y={seg.y + 17} className="fill-slate-800 font-mono text-[10px] font-bold dark:fill-slate-200">
            {seg.lbl}
          </text>
          <text x={68} y={seg.y + 32} className="fill-slate-500 font-mono text-[8.8px] dark:fill-slate-400">
            {seg.sub}
          </text>
        </g>
      ))}

      {/* Inode Detail Block */}
      <rect x={344} y={176} width={286} height={290} rx={5} strokeWidth={1.5} className="fill-white stroke-violet-600 dark:fill-slate-900 dark:stroke-violet-400" />
      <rect x={344} y={176} width={286} height={28} rx={4} className="fill-violet-600/12 dark:fill-violet-500/15" />
      <text x={487} y={194} textAnchor="middle" className="fill-violet-900 font-mono text-[10.5px] font-bold dark:fill-violet-200">
        INODE #4821  (NO FILENAME HERE)
      </text>
      <text x={360} y={224} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">mode:  -rw-r-----   links: 1</text>
      <text x={360} y={242} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">uid:   0 (root)     size:  18,432 B</text>
      <text x={360} y={260} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">mtime: 2026-12-22   blocks: 5</text>
      <line x1={358} y1={274} x2={616} y2={274} strokeWidth={1} className="stroke-violet-400/40" />
      {[
        { y: 300, txt: "direct[0]      → blk 104", clr: "fill-emerald-700 dark:fill-emerald-300" },
        { y: 330, txt: "direct[1]      → blk 118", clr: "fill-emerald-700 dark:fill-emerald-300" },
        { y: 360, txt: "direct[2..11]  → ...", clr: "fill-slate-500 dark:fill-slate-400" },
        { y: 396, txt: "single indir   → blk 209", clr: "fill-amber-700 dark:fill-amber-300" },
        { y: 426, txt: "double indir   → blk 512", clr: "fill-amber-700 dark:fill-amber-300" },
      ].map((r) => (
        <text key={r.txt} x={360} y={r.y} className={cn("font-mono text-[10px] font-bold", r.clr)}>
          {r.txt}
        </text>
      ))}

      {/* Lookup arrow from dentry -> inode */}
      <Arrow d="M760,126 V154 H487 V174" uid={uid} tone="sky" label="resolve inode #" lx={624} ly={148} />

      {/* Data blocks */}
      {[
        { y: 274, title: "Block #104", sub: "bytes 0 – 4095", bar: "stroke-emerald-600" },
        { y: 336, title: "Block #118", sub: "bytes 4096 – 8191", bar: "stroke-emerald-600" },
        { y: 398, title: "Indirect #209", sub: "1024 × 4B block ptrs", bar: "stroke-amber-600" },
      ].map((blk) => (
        <g key={blk.title}>
          <rect x={710} y={blk.y} width={210} height={50} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={710} y1={blk.y} x2={710} y2={blk.y + 50} strokeWidth={4} className={blk.bar} />
          <text x={726} y={blk.y + 22} className="fill-slate-900 font-mono text-[11px] font-bold dark:fill-slate-100">
            {blk.title}
          </text>
          <text x={726} y={blk.y + 39} className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">
            {blk.sub}
          </text>
        </g>
      ))}
      <Arrow d="M630,299 H708" uid={uid} tone="emerald" />
      <Arrow d="M630,361 H708" uid={uid} tone="emerald" />
      <Arrow d="M630,423 H708" uid={uid} tone="amber" />

      <text x={480} y={518} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
        Deleting a filename only decrements inode.link_count; data blocks are freed when link_count == 0 &amp; no open fds remain.
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Deadlock cycle                                                          */
/* -------------------------------------------------------------------------- */

function DeadlockCycle() {
  const uid = "dl";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="dl-title" className="h-auto w-full font-sans">
      <title id="dl-title">Deadlock Resource Allocation Graph Showing Circular Wait</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="dl-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={960} height={580} rx={8} fill="url(#dl-grid)" className="text-slate-500" />

      <text x={36} y={34} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400">
        RESOURCE ALLOCATION GRAPH (RAG) · SINGLE-INSTANCE DEADLOCK CYCLE
      </text>

      {/* Left panel: Thread A / Mutex M1 / Mutex M2 / Thread B */}
      <rect x={40} y={56} width={580} height={396} rx={6} strokeWidth={1.5} className="fill-white/75 stroke-slate-300 dark:fill-slate-900/60 dark:stroke-slate-700" />

      {/* Processes (circles/ovals per textbook RAG) */}
      <rect x={76} y={102} width={170} height={74} rx={37} strokeWidth={2} className="fill-indigo-50 stroke-indigo-600 dark:fill-indigo-950/60 dark:stroke-indigo-400" />
      <text x={161} y={134} textAnchor="middle" className="fill-indigo-950 text-[13px] font-bold dark:fill-indigo-200">Thread A</text>
      <text x={161} y={152} textAnchor="middle" className="fill-indigo-700 font-mono text-[9px] dark:fill-indigo-300">lock(M1) → lock(M2)</text>

      <rect x={414} y={326} width={170} height={74} rx={37} strokeWidth={2} className="fill-indigo-50 stroke-indigo-600 dark:fill-indigo-950/60 dark:stroke-indigo-400" />
      <text x={499} y={358} textAnchor="middle" className="fill-indigo-950 text-[13px] font-bold dark:fill-indigo-200">Thread B</text>
      <text x={499} y={376} textAnchor="middle" className="fill-indigo-700 font-mono text-[9px] dark:fill-indigo-300">lock(M2) → lock(M1)</text>

      {/* Resources (squares with instance dot per textbook RAG) */}
      {[
        { x: 424, y: 102, title: "Mutex M1", sub: "1 instance" },
        { x: 86, y: 326, title: "Mutex M2", sub: "1 instance" },
      ].map((r) => (
        <g key={r.title}>
          <rect x={r.x} y={r.y} width={150} height={74} rx={4} strokeWidth={2} className="fill-sky-50 stroke-sky-600 dark:fill-sky-950/60 dark:stroke-sky-400" />
          <circle cx={r.x + 75} cy={r.y + 18} r={4.5} className="fill-sky-600 dark:fill-sky-300" />
          <text x={r.x + 75} y={r.y + 42} textAnchor="middle" className="fill-sky-950 font-mono text-[12px] font-bold dark:fill-sky-200">{r.title}</text>
          <text x={r.x + 75} y={r.y + 59} textAnchor="middle" className="fill-sky-700 font-mono text-[9px] dark:fill-sky-300">{r.sub}</text>
        </g>
      ))}

      {/* RAG Edges */}
      <Arrow d="M424,139 H248" uid={uid} tone="emerald" label="assigned to (held)" lx={336} ly={128} />
      <Arrow d="M236,363 H412" uid={uid} tone="emerald" label="assigned to (held)" lx={324} ly={352} />
      <Arrow d="M161,176 V324" uid={uid} tone="rose" label="requests (blocked)" lx={172} ly={252} anchor="start" dashed />
      <Arrow d="M499,326 V178" uid={uid} tone="rose" label="requests (blocked)" lx={488} ly={252} anchor="end" dashed />

      {/* Center cycle badge */}
      <rect x={264} y={232} width={132} height={36} rx={4} strokeWidth={1.5} className="fill-rose-50 stroke-rose-600 dark:fill-rose-950 dark:stroke-rose-400" />
      <text x={330} y={254} textAnchor="middle" className="fill-rose-800 font-mono text-[10px] font-bold dark:fill-rose-200">
        DEADLOCK CYCLE
      </text>

      {/* Right panel: 4 Coffman Conditions checklist */}
      <rect x={644} y={56} width={276} height={396} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={644} y={56} width={276} height={30} rx={5} className="fill-rose-600/12 dark:fill-rose-500/15" />
      <text x={782} y={75} textAnchor="middle" className="fill-rose-900 font-mono text-[10px] font-bold dark:fill-rose-200">
        COFFMAN CONDITIONS (ALL 4)
      </text>
      {[
        { num: "01", name: "Mutual Exclusion", desc: "Only 1 thread holds a mutex." },
        { num: "02", name: "Hold & Wait", desc: "Holds M1 while awaiting M2." },
        { num: "03", name: "No Preemption", desc: "OS won't steal a held lock." },
        { num: "04", name: "Circular Wait", desc: "A → M2 → B → M1 → A." },
      ].map((c, i) => (
        <g key={c.num}>
          <text x={662} y={120 + i * 74} className="fill-rose-600 font-mono text-[11px] font-bold dark:fill-rose-400">
            {c.num}
          </text>
          <text x={688} y={120 + i * 74} className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">
            {c.name}
          </text>
          <text x={688} y={138 + i * 74} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {c.desc}
          </text>
          {i < 3 ? <line x1={662} y1={162 + i * 74} x2={902} y2={162 + i * 74} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-800" /> : null}
        </g>
      ))}
      <text x={782} y={422} textAnchor="middle" className="fill-emerald-700 font-mono text-[9.5px] font-bold dark:fill-emerald-300">
        Break ANY 1 → deadlock impossible
      </text>

      {/* Bottom fix banner */}
      <rect x={40} y={478} width={880} height={62} rx={5} strokeWidth={1.5} className="fill-emerald-50/70 stroke-emerald-600 dark:fill-emerald-950/30 dark:stroke-emerald-500" />
      <text x={60} y={503} className="fill-emerald-900 font-mono text-[10.5px] font-bold dark:fill-emerald-200">
        PREVENTION (GLOBAL LOCK ORDERING):
      </text>
      <text x={60} y={523} className="fill-emerald-800 font-mono text-[10px] dark:fill-emerald-300">
        Require every thread to lock in ascending ID order:  Thread A: lock(M1) → lock(M2)   |   Thread B: lock(M1) → lock(M2)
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
    <svg viewBox="0 0 960 580" role="img" aria-labelledby="net-title" className="h-auto w-full font-sans">
      <title id="net-title">Linux Kernel Network Stack and Container Isolation Boundaries</title>
      <Defs uid={uid} />
      <defs>
        <pattern id="net-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={960} height={580} rx={8} fill="url(#net-grid)" className="text-slate-500" />

      <text x={36} y={34} className="fill-slate-600 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-400">
        PACKET PATH (TX / RX) · KERNEL NETWORK STACK &amp; LINUX ISOLATION PRIMITIVES
      </text>

      {/* Pipeline stages */}
      {[
        { x: 36, title: "Application", sub: "send(fd, buf, len)", hdr: "User Buffer", bar: "stroke-slate-600" },
        { x: 214, title: "BSD Socket", sub: "sk_buff queue", hdr: "Ring 3 → Ring 0", bar: "stroke-indigo-600" },
        { x: 392, title: "TCP / UDP", sub: "ports · seq · csum", hdr: "L4 Segment", bar: "stroke-violet-600" },
        { x: 570, title: "IP / Routing", sub: "netfilter · iptables", hdr: "L3 Packet", bar: "stroke-amber-600" },
        { x: 748, title: "NIC Driver", sub: "DMA ring · NAPI", hdr: "L2 Frame", bar: "stroke-emerald-600" },
      ].map((st) => (
        <g key={st.title}>
          <rect x={st.x} y={62} width={160} height={92} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={st.x} y1={62} x2={st.x + 160} y2={62} strokeWidth={4} className={st.bar} />
          <text x={st.x + 80} y={84} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px] font-bold tracking-[0.1em] dark:fill-slate-400">
            {st.hdr}
          </text>
          <text x={st.x + 80} y={110} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">
            {st.title}
          </text>
          <text x={st.x + 80} y={132} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {st.sub}
          </text>
        </g>
      ))}
      <Arrow d="M196,108 H212" uid={uid} tone="slate" />
      <Arrow d="M374,108 H390" uid={uid} tone="indigo" />
      <Arrow d="M552,108 H568" uid={uid} tone="violet" />
      <Arrow d="M730,108 H746" uid={uid} tone="amber" />

      {/* Encapsulation bar */}
      <rect x={36} y={176} width={694} height={42} rx={4} strokeWidth={1.2} className="fill-slate-50 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700" />
      <text x={54} y={201} className="fill-slate-600 font-mono text-[9.5px] font-bold dark:fill-slate-400">
        ENCAPSULATION:
      </text>
      <rect x={160} y={185} width={96} height={24} rx={2} className="fill-emerald-600/20 stroke-emerald-600" strokeWidth={1} />
      <text x={208} y={201} textAnchor="middle" className="fill-emerald-900 font-mono text-[9px] font-bold dark:fill-emerald-200">ETH HDR</text>
      <rect x={260} y={185} width={96} height={24} rx={2} className="fill-amber-600/20 stroke-amber-600" strokeWidth={1} />
      <text x={308} y={201} textAnchor="middle" className="fill-amber-900 font-mono text-[9px] font-bold dark:fill-amber-200">IP HDR</text>
      <rect x={360} y={185} width={96} height={24} rx={2} className="fill-violet-600/20 stroke-violet-600" strokeWidth={1} />
      <text x={408} y={201} textAnchor="middle" className="fill-violet-900 font-mono text-[9px] font-bold dark:fill-violet-200">TCP HDR</text>
      <rect x={460} y={185} width={250} height={24} rx={2} className="fill-indigo-600/15 stroke-indigo-600" strokeWidth={1} />
      <text x={585} y={201} textAnchor="middle" className="fill-indigo-900 font-mono text-[9px] font-bold dark:fill-indigo-200">APPLICATION PAYLOAD</text>

      {/* Physical Wire */}
      <rect x={748} y={214} width={160} height={60} rx={4} strokeWidth={1.5} className="fill-slate-800 stroke-slate-600 dark:fill-slate-950 dark:stroke-slate-600" />
      <text x={828} y={240} textAnchor="middle" className="fill-white font-mono text-[11px] font-bold">PHYSICAL WIRE</text>
      <text x={828} y={258} textAnchor="middle" className="fill-slate-300 font-mono text-[9px]">Ethernet / Wi-Fi / PCIe</text>
      <Arrow d="M804,154 V212" uid={uid} tone="emerald" label="TX" lx={792} ly={188} anchor="end" />
      <Arrow d="M852,214 V156" uid={uid} tone="sky" label="RX" lx={864} ly={188} anchor="start" dashed />

      {/* Container isolation panel */}
      <rect x={36} y={316} width={888} height={206} rx={6} strokeWidth={1.5} className="fill-white/75 stroke-slate-400 dark:fill-slate-900/60 dark:stroke-slate-700" />
      <rect x={36} y={316} width={888} height={30} rx={5} className="fill-slate-700/10 dark:fill-slate-700/35" />
      <text x={56} y={335} className="fill-slate-800 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-200">
        LINUX CONTAINER ISOLATION  (NAMESPACES = VISIBILITY  ·  CGROUPS V2 = RESOURCE LIMITS)
      </text>

      {[
        { x: 56, title: "Network Namespace", items: ["Own IP & routing table", "veth pair ↔ docker0 bridge", "Isolated ports & iptables"], bar: "stroke-sky-600" },
        { x: 352, title: "PID / Mount / User NS", items: ["Container sees own PID 1", "Private rootfs (overlayfs)", "UID/GID remapping"], bar: "stroke-violet-600" },
        { x: 648, title: "Control Groups (cgroups v2)", items: ["cpu.max  (CPU quota)", "memory.max (OOM guard)", "io.max (disk bandwidth)"], bar: "stroke-emerald-600" },
      ].map((c) => (
        <g key={c.title}>
          <rect x={c.x} y={368} width={256} height={130} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={c.x} y1={368} x2={c.x + 256} y2={368} strokeWidth={4} className={c.bar} />
          <text x={c.x + 128} y={394} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">
            {c.title}
          </text>
          {c.items.map((it, i) => (
            <text key={it} x={c.x + 18} y={422 + i * 24} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">
              • {it}
            </text>
          ))}
        </g>
      ))}

      <text x={480} y={554} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
        Containers share the host Linux kernel — isolation is enforced via kernel namespaces, cgroups v2, and seccomp filters.
      </text>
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
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-primary">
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

      <div className="mt-4 overflow-x-auto rounded-xl border border-border/60 bg-muted/50 p-2 sm:p-4">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/65 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setExpanded(false)}
        >
          <div
            ref={dialogRef}
            className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-card shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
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
            <div className="overflow-auto bg-muted/50 p-4 sm:p-6">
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
