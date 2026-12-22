import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

import { getLessonDiagramKey, type LessonDiagramKey } from "@/lib/lesson";

import {
  AccessMatrix,
  Hypervisor,
  LinuxKernel,
  NetworkModel,
  WindowsNT,
} from "./diagrams/advanced";
import {
  BurstCycle,
  StructureLayers,
  SchedulingQueues,
  SyscallSequence,
  SystemArchitecture,
} from "./diagrams/basics";
import { FileSystemLayout, DiskStructure, RaidLevels } from "./diagrams/storage";
import {
  AddressTranslation,
  DemandPaging,
  ThrashingCurve,
} from "./diagrams/memory";
import {
  MonitorFigure,
  ProcessStateMachine,
  ResourceAllocationGraph,
} from "./diagrams/process";

/**
 * Hand-drawn SVG figures for each lesson, following the classic diagrams of
 * "Operating System Concepts" (states, labels, and layout conventions).
 *
 * The lesson Markdown ships ASCII "diagrams" inside fenced code blocks. In the
 * app we drop those and render these instead: they scale cleanly, respect the
 * light/dark theme, and are readable on small screens (the wrapper scrolls).
 */

const DIAGRAMS: Record<
  LessonDiagramKey,
  { title: string; subtitle: string; render: () => ReactNode }
> = {
  system: {
    title: "System architecture",
    subtitle: "How user space, the kernel, and the hardware fit together.",
    render: () => <SystemArchitecture />,
  },
  structure: {
    title: "Layered operating system",
    subtitle: "Each layer only uses the layers beneath it.",
    render: () => <StructureLayers />,
  },
  syscall: {
    title: "System call sequence",
    subtitle: "How read() crosses from ring 3 into the kernel and back out.",
    render: () => <SyscallSequence />,
  },
  process: {
    title: "Process state machine",
    subtitle: "Every state a process moves through, and what triggers each transition.",
    render: () => <ProcessStateMachine />,
  },
  burst: {
    title: "CPU–I/O burst cycle",
    subtitle: "Processes alternate between CPU bursts and I/O bursts.",
    render: () => <BurstCycle />,
  },
  queues: {
    title: "Process scheduling queues",
    subtitle: "Job, ready, and device queues — and who moves processes between them.",
    render: () => <SchedulingQueues />,
  },
  sync: {
    title: "Monitors & condition variables",
    subtitle: "A lock plus waiting queues: the structured way to synchronize.",
    render: () => <MonitorFigure />,
  },
  deadlock: {
    title: "Resource allocation graph",
    subtitle: "Processes, resource instances, and the cycle that means deadlock.",
    render: () => <ResourceAllocationGraph />,
  },
  memory: {
    title: "Address translation",
    subtitle: "How a virtual address becomes a physical frame via the TLB and page table.",
    render: () => <AddressTranslation />,
  },
  vm: {
    title: "Demand paging",
    subtitle: "The page-fault path: trap, fetch the page, restart the instruction.",
    render: () => <DemandPaging />,
  },
  thrashing: {
    title: "Thrashing & the working set",
    subtitle: "What happens when the working sets no longer fit in memory.",
    render: () => <ThrashingCurve />,
  },
  filesystem: {
    title: "File-system layers",
    subtitle: "From a path lookup down to the blocks on disk.",
    render: () => <FileSystemLayout />,
  },
  disk: {
    title: "Disk structure",
    subtitle: "Platters, tracks, sectors, cylinders — and what a seek costs.",
    render: () => <DiskStructure />,
  },
  raid: {
    title: "RAID levels",
    subtitle: "Striping, mirroring, and parity across disks.",
    render: () => <RaidLevels />,
  },
  network: {
    title: "Network model & client–server",
    subtitle: "Layered protocols, encapsulation, and the request/response loop.",
    render: () => <NetworkModel />,
  },
  hypervisor: {
    title: "Type 1 vs Type 2 hypervisors",
    subtitle: "Where the hypervisor sits, and what a guest actually sees.",
    render: () => <Hypervisor />,
  },
  protection: {
    title: "Access matrix",
    subtitle: "Domains × objects: who may do what, and how it is enforced.",
    render: () => <AccessMatrix />,
  },
  linux: {
    title: "The Linux system",
    subtitle: "User space, the system-call interface, and the monolithic kernel.",
    render: () => <LinuxKernel />,
  },
  windows: {
    title: "Windows NT architecture",
    subtitle: "Executive, kernel, HAL — and the ring 3 / ring 0 split.",
    render: () => <WindowsNT />,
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
