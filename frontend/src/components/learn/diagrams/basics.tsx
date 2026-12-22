import { Arrow, Defs, Grid, FigureLabel, FigureCaption } from "./primitives";

/* -------------------------------------------------------------------------- */
/* 1. Computer-system organization                                            */
/* -------------------------------------------------------------------------- */

export function SystemArchitecture() {
  const uid = "sys";
  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        Computer-system organization: CPU, main memory, system bus, and device
        controllers
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>01 / COMPUTER-SYSTEM ORGANIZATION</FigureLabel>

      {/* Dashed boundary of the whole computer system */}
      <rect
        x={24}
        y={48}
        width={912}
        height={494}
        rx={8}
        fill="none"
        strokeWidth={1.4}
        strokeDasharray="8 6"
        className="stroke-slate-400 dark:stroke-slate-500"
      />
      <text
        x={38}
        y={294}
        textAnchor="middle"
        transform="rotate(-90 38 294)"
        className="fill-slate-600 font-mono text-[9.5px] font-bold tracking-[0.18em] dark:fill-slate-400"
      >
        COMPUTER SYSTEM
      </text>

      {/* Legend: two arrow styles */}
      <g>
        <text
          x={660}
          y={64}
          className="fill-slate-600 font-mono text-[9px] font-bold tracking-[0.14em] dark:fill-slate-400"
        >
          LEGEND
        </text>
        <line
          x1={660}
          y1={82}
          x2={690}
          y2={82}
          strokeWidth={1.8}
          className="stroke-slate-600 dark:stroke-slate-400"
        />
        <text
          x={698}
          y={86}
          className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400"
        >
          control / status
        </text>
        <line
          x1={660}
          y1={106}
          x2={690}
          y2={106}
          strokeWidth={1.8}
          strokeDasharray="6 5"
          className="stroke-slate-600 dark:stroke-slate-400"
        />
        <text
          x={698}
          y={110}
          className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400"
        >
          data transfer
        </text>
      </g>

      {/* CPU */}
      <rect
        x={380}
        y={88}
        width={200}
        height={64}
        rx={5}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={480}
        y={114}
        textAnchor="middle"
        className="fill-slate-900 text-[14px] font-bold dark:fill-slate-100"
      >
        CPU
      </text>
      <text
        x={480}
        y={136}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        control unit · ALU · registers
      </text>

      {/* CPU -> Operating System (control) */}
      <Arrow d="M440,152 V174" uid={uid} tone="slate" />

      {/* Operating System band overlaying the centre column */}
      <rect
        x={320}
        y={176}
        width={320}
        height={56}
        rx={5}
        strokeWidth={1.5}
        className="fill-slate-200/70 stroke-slate-500 dark:fill-slate-700/60 dark:stroke-slate-500"
      />
      <text
        x={480}
        y={200}
        textAnchor="middle"
        className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100"
      >
        Operating System (controls the hardware)
      </text>
      <text
        x={480}
        y={219}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300"
      >
        system calls · scheduling · memory · I/O
      </text>

      {/* Operating System -> Main Memory (control) */}
      <Arrow d="M440,232 V254" uid={uid} tone="slate" />

      {/* Main memory */}
      <rect
        x={340}
        y={256}
        width={280}
        height={64}
        rx={5}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={480}
        y={282}
        textAnchor="middle"
        className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100"
      >
        Main Memory
      </text>
      <text
        x={480}
        y={302}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        DRAM · page frames · buffers
      </text>

      {/* Data path between CPU and memory (dashed) */}
      <Arrow
        d="M580,120 H660 V290 H624"
        uid={uid}
        tone="sky"
        dashed
      />

      {/* Main memory -> system bus */}
      <Arrow d="M480,320 V394" uid={uid} tone="slate" />

      {/* System bus: double line */}
      <line
        x1={60}
        y1={396}
        x2={900}
        y2={396}
        strokeWidth={2}
        className="stroke-slate-700 dark:stroke-slate-300"
      />
      <line
        x1={60}
        y1={406}
        x2={900}
        y2={406}
        strokeWidth={2}
        className="stroke-slate-700 dark:stroke-slate-300"
      />
      <text
        x={170}
        y={388}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[10px] font-bold dark:fill-slate-400"
      >
        system bus (address · data · control)
      </text>

      {/* Bus -> device controllers */}
      {[135, 455, 620, 795].map((cx) => (
        <Arrow
          key={cx}
          d={`M${cx},408 V438`}
          uid={uid}
          tone="slate"
          width={1.6}
        />
      ))}

      {/* Device row */}
      {[
        { x: 60, w: 150, title: "Disk controller", sub: "SCSI / NVMe · DMA" },
        { x: 250, w: 110, title: "Disk", sub: "blocks · storage" },
        { x: 390, w: 130, title: "Keyboard", sub: "input · IRQ" },
        { x: 560, w: 120, title: "Monitor", sub: "display output" },
        { x: 720, w: 150, title: "Network card", sub: "packets · IRQ / DMA" },
      ].map((dev) => (
        <g key={dev.title}>
          <rect
            x={dev.x}
            y={440}
            width={dev.w}
            height={64}
            rx={5}
            strokeWidth={1.5}
            className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
          />
          <text
            x={dev.x + dev.w / 2}
            y={466}
            textAnchor="middle"
            className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100"
          >
            {dev.title}
          </text>
          <text
            x={dev.x + dev.w / 2}
            y={486}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400"
          >
            {dev.sub}
          </text>
        </g>
      ))}

      {/* Disk controller <-> Disk */}
      <Arrow d="M212,462 H246" uid={uid} tone="slate" width={1.6} />
      <Arrow
        d="M248,484 H214"
        uid={uid}
        tone="sky"
        dashed
        width={1.6}
      />

      <FigureCaption>
        Computer-system organization: CPU, main memory, a shared system bus, and
        device controllers.
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. The layered approach                                                    */
/* -------------------------------------------------------------------------- */

const LAYERS: { n: string; title: string; sub: string; tint: string }[] = [
  {
    n: "L5",
    title: "Users",
    sub: "people at terminals · shells",
    tint: "fill-slate-500/15 dark:fill-slate-400/15",
  },
  {
    n: "L4",
    title: "Application programs",
    sub: "editors · browsers · compilers",
    tint: "fill-violet-500/15 dark:fill-violet-400/15",
  },
  {
    n: "L3",
    title: "OS services & system calls",
    sub: "open() · read() · fork() · exec()",
    tint: "fill-indigo-500/15 dark:fill-indigo-400/15",
  },
  {
    n: "L2",
    title: "Kernel / process & memory",
    sub: "scheduler · VM · file systems",
    tint: "fill-sky-500/15 dark:fill-sky-400/15",
  },
  {
    n: "L1",
    title: "Device drivers",
    sub: "block · char · network drivers",
    tint: "fill-emerald-500/15 dark:fill-emerald-400/15",
  },
  {
    n: "L0",
    title: "Hardware",
    sub: "CPU · memory · I/O devices",
    tint: "fill-amber-500/15 dark:fill-amber-400/15",
  },
];

export function StructureLayers() {
  const uid = "layer";
  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        The layered approach: six layers from hardware at the bottom to users at
        the top
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>02 / THE LAYERED APPROACH</FigureLabel>

      {/* Stacked bands, bottom (L0) -> top (L5) */}
      {LAYERS.map((layer, i) => {
        const y = 96 + i * 68;
        return (
          <g key={layer.n}>
            <rect
              x={200}
              y={y}
              width={560}
              height={60}
              rx={6}
              strokeWidth={1.5}
              className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
            />
            <rect
              x={200}
              y={y}
              width={52}
              height={60}
              rx={6}
              className={layer.tint}
            />
            <text
              x={226}
              y={y + 35}
              textAnchor="middle"
              className="fill-slate-700 font-mono text-[13px] font-bold dark:fill-slate-200"
            >
              {layer.n}
            </text>
            <text
              x={270}
              y={y + 26}
              className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100"
            >
              {layer.title}
            </text>
            <text
              x={270}
              y={y + 45}
              className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
            >
              {layer.sub}
            </text>
          </g>
        );
      })}

      {/* Left bracket + rule of the layered design */}
      <path
        d="M186,96 H176 V496 H186"
        fill="none"
        strokeWidth={1.6}
        className="stroke-slate-500 dark:stroke-slate-400"
      />
      <text
        x={140}
        y={272}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[11px] font-bold dark:fill-slate-400"
      >
        each layer uses
      </text>
      <text
        x={140}
        y={290}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[11px] font-bold dark:fill-slate-400"
      >
        only the layers
      </text>
      <text
        x={140}
        y={308}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[11px] font-bold dark:fill-slate-400"
      >
        below it
      </text>
      <text
        x={140}
        y={246}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9px] tracking-[0.12em] dark:fill-slate-400"
      >
        ABSTRACTION
      </text>

      {/* Right side: request goes down, response comes back up */}
      <Arrow
        d="M866,104 V484"
        uid={uid}
        tone="indigo"
        width={2}
      />
      <text
        x={866}
        y={88}
        textAnchor="middle"
        className="fill-indigo-600 font-mono text-[11px] font-bold dark:fill-indigo-300"
      >
        request
      </text>
      <Arrow
        d="M806,484 V104"
        uid={uid}
        tone="emerald"
        width={2}
      />
      <text
        x={806}
        y={508}
        textAnchor="middle"
        className="fill-emerald-600 font-mono text-[11px] font-bold dark:fill-emerald-300"
      >
        response
      </text>

      <FigureCaption>
        The layered approach: each layer hides detail and relies only on the
        layers beneath it.
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. System-call sequence                                                    */
/* -------------------------------------------------------------------------- */

export function SyscallSequence() {
  const uid = "sc";
  const steps = [
    {
      x: 40,
      step: "STEP 1",
      title: "Application",
      code: "read(fd, buf, n)",
      l1: "user code · ring 3 · mode bit 1",
      l2: "blocks until the kernel replies",
    },
    {
      x: 270,
      step: "STEP 2",
      title: "C library",
      code: "syscall number → RAX",
      l1: "glibc wrapper: mov $nr, %rax",
      l2: "sets up arguments, then SYSCALL",
    },
    {
      x: 500,
      step: "STEP 3",
      title: "Trap / SYSCALL",
      code: "save user state, jump via IDT",
      l1: "switch to the kernel stack",
      l2: "privilege level 3 → 0",
    },
    {
      x: 730,
      step: "STEP 4",
      title: "Kernel handler",
      code: "validate args · copy_from_user",
      l1: "perform the I/O, wake the process",
      l2: "sys_read() · scheduler · driver",
    },
  ];

  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        System-call sequence: application, C library, trap into the kernel, and
        the kernel handler
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>03 / SYSTEM-CALL SEQUENCE</FigureLabel>

      <text
        x={40}
        y={70}
        className="fill-slate-600 font-mono text-[11px] dark:fill-slate-400"
      >
        one call from user mode, through the trap gate, and back again
      </text>

      {/* Step boxes */}
      {steps.map((s) => (
        <g key={s.step}>
          <rect
            x={s.x}
            y={170}
            width={190}
            height={112}
            rx={6}
            strokeWidth={1.5}
            className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
          />
          <rect
            x={s.x}
            y={170}
            width={190}
            height={26}
            rx={6}
            className="fill-slate-200/70 dark:fill-slate-700/60"
          />
          <text
            x={s.x + 95}
            y={188}
            textAnchor="middle"
            className="fill-slate-700 font-mono text-[9.5px] font-bold tracking-[0.1em] dark:fill-slate-300"
          >
            {s.step}
          </text>
          <text
            x={s.x + 95}
            y={224}
            textAnchor="middle"
            className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100"
          >
            {s.title}
          </text>
          <text
            x={s.x + 95}
            y={248}
            textAnchor="middle"
            className="fill-slate-600 font-mono text-[9.5px] font-bold dark:fill-slate-300"
          >
            {s.code}
          </text>
          <text
            x={s.x + 95}
            y={266}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[8.5px] dark:fill-slate-400"
          >
            {s.l1}
          </text>
          <text
            x={s.x + 95}
            y={278}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[8.5px] dark:fill-slate-400"
          >
            {s.l2}
          </text>
        </g>
      ))}

      {/* Forward arrows between the steps */}
      <Arrow d="M232,226 H266" uid={uid} tone="indigo" />
      <text
        x={249}
        y={154}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        invoke
      </text>
      <Arrow d="M462,226 H496" uid={uid} tone="rose" />
      <text
        x={479}
        y={154}
        textAnchor="middle"
        className="fill-rose-600 font-mono text-[9.5px] font-bold dark:fill-rose-300"
      >
        ring 3 → ring 0
      </text>
      <Arrow d="M692,226 H726" uid={uid} tone="rose" />
      <text
        x={709}
        y={154}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        IDT gate
      </text>

      {/* Step badges above the arrows */}
      {[135, 365, 595, 825].map((cx, i) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy={144}
            r={11}
            strokeWidth={1.5}
            className="fill-white stroke-slate-500 dark:fill-slate-900 dark:stroke-slate-400"
          />
          <text
            x={cx}
            y={148}
            textAnchor="middle"
            className="fill-slate-600 font-mono text-[10px] font-bold dark:fill-slate-300"
          >
            {i + 1}
          </text>
        </g>
      ))}

      {/* Return path back to the application */}
      <Arrow
        d="M825,286 V330 Q825,370 785,370 H175 Q135,370 135,330 V288"
        uid={uid}
        tone="emerald"
        width={2}
      />
      <text
        x={480}
        y={360}
        textAnchor="middle"
        className="fill-emerald-700 font-mono text-[10.5px] font-bold dark:fill-emerald-300"
      >
        return value in RAX · SYSRET → ring 3
      </text>

      {/* Privilege badges */}
      <rect
        x={40}
        y={420}
        width={200}
        height={34}
        rx={5}
        strokeWidth={1.4}
        className="fill-slate-100 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600"
      />
      <text
        x={140}
        y={441}
        textAnchor="middle"
        className="fill-slate-700 font-mono text-[10.5px] font-bold dark:fill-slate-300"
      >
        RING 3 · user mode
      </text>
      <rect
        x={720}
        y={420}
        width={200}
        height={34}
        rx={5}
        strokeWidth={1.4}
        className="fill-rose-50 stroke-rose-500 dark:fill-rose-950 dark:stroke-rose-400"
      />
      <text
        x={820}
        y={441}
        textAnchor="middle"
        className="fill-rose-800 font-mono text-[10.5px] font-bold dark:fill-rose-200"
      >
        RING 0 · kernel mode
      </text>

      <FigureCaption>
        A system call: the library wrapper traps into the kernel, the handler
        runs, and the result returns in RAX.
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. CPU–I/O burst cycle                                                     */
/* -------------------------------------------------------------------------- */

const BURSTS: {
  kind: "cpu" | "io";
  x: number;
  w: number;
  label: string;
}[] = [
  { kind: "cpu", x: 30, w: 170, label: "CPU burst" },
  { kind: "io", x: 206, w: 120, label: "I/O burst" },
  { kind: "cpu", x: 332, w: 105, label: "CPU burst" },
  { kind: "io", x: 443, w: 80, label: "I/O burst" },
  { kind: "cpu", x: 529, w: 205, label: "CPU burst" },
  { kind: "io", x: 740, w: 55, label: "I/O burst" },
  { kind: "cpu", x: 801, w: 130, label: "CPU burst (exits)" },
];

export function BurstCycle() {
  const uid = "burst";
  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        CPU–I/O burst cycle: a process alternates between CPU bursts and I/O
        bursts
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>04 / CPU-I/O BURST CYCLE</FigureLabel>

      <text
        x={36}
        y={70}
        className="fill-slate-600 font-mono text-[11px] dark:fill-slate-400"
      >
        one process, from its first instruction to termination
      </text>

      {/* Alternating burst bars */}
      {BURSTS.map((b, i) => (
        <g key={`${b.kind}-${i}`}>
          <rect
            x={b.x}
            y={170}
            width={b.w}
            height={60}
            rx={8}
            strokeWidth={1.5}
            className={
              b.kind === "cpu"
                ? "fill-violet-500/20 stroke-violet-600 dark:fill-violet-400/20 dark:stroke-violet-400"
                : "fill-sky-500/20 stroke-sky-600 dark:fill-sky-400/20 dark:stroke-sky-400"
            }
          />
          <text
            x={b.x + b.w / 2}
            y={204}
            textAnchor="middle"
            className={
              (b.kind === "cpu"
                ? "fill-violet-800 dark:fill-violet-200"
                : "fill-sky-800 dark:fill-sky-200") +
              (b.w < 90 ? " text-[9px]" : " text-[11px]") +
              " font-bold"
            }
          >
            {b.label}
          </text>
          <text
            x={b.x + b.w / 2}
            y={252}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400"
          >
            {b.kind === "cpu" ? "execute" : "wait"}
          </text>
          <text
            x={b.x + b.w / 2}
            y={268}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[8.5px] dark:fill-slate-500"
          >
            {`#${i + 1}`}
          </text>
        </g>
      ))}

      {/* Note under the first pair */}
      <text
        x={178}
        y={306}
        textAnchor="middle"
        className="fill-slate-600 text-[11.5px] font-semibold dark:fill-slate-300"
      >
        a process alternates between CPU bursts and I/O bursts
      </text>
      <path
        d="M178,292 V278"
        fill="none"
        strokeWidth={1.4}
        strokeDasharray="3 3"
        className="stroke-slate-400 dark:stroke-slate-500"
      />

      {/* Exit arrow from the last CPU burst */}
      <Arrow d="M866,232 V336" uid={uid} tone="rose" width={2} />
      <text
        x={856}
        y={328}
        textAnchor="end"
        className="fill-rose-600 font-mono text-[10.5px] font-bold dark:fill-rose-300"
      >
        exit / terminate
      </text>

      {/* Baseline time arrow */}
      <Arrow
        d="M24,378 H936"
        uid={uid}
        tone="slate"
        width={2}
      />
      <text
        x={480}
        y={370}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[11px] font-bold dark:fill-slate-400"
      >
        time
      </text>

      {/* Small colour key */}
      <g>
        <rect
          x={330}
          y={430}
          width={22}
          height={14}
          rx={4}
          strokeWidth={1.5}
          className="fill-violet-500/20 stroke-violet-600 dark:fill-violet-400/20 dark:stroke-violet-400"
        />
        <text
          x={360}
          y={441}
          className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400"
        >
          instructions run on the CPU
        </text>
        <rect
          x={560}
          y={430}
          width={22}
          height={14}
          rx={4}
          strokeWidth={1.5}
          className="fill-sky-500/20 stroke-sky-600 dark:fill-sky-400/20 dark:stroke-sky-400"
        />
        <text
          x={590}
          y={441}
          className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400"
        >
          process waits for a device
        </text>
      </g>

      <FigureCaption>
        The CPU–I/O burst cycle: the scheduler decides how long each burst runs
        before switching.
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Process-scheduling queues                                               */
/* -------------------------------------------------------------------------- */

export function SchedulingQueues() {
  const uid = "q";
  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        Process-scheduling queues: job queue, ready queue, device queue, and the
        CPU
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>05 / PROCESS-SCHEDULING QUEUES</FigureLabel>

      {/* Job queue */}
      <rect
        x={40}
        y={96}
        width={300}
        height={96}
        rx={6}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={190}
        y={130}
        textAnchor="middle"
        className="fill-slate-900 text-[13.5px] font-bold dark:fill-slate-100"
      >
        Job queue
      </text>
      <text
        x={190}
        y={152}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400"
      >
        all processes in the system
      </text>
      <text
        x={190}
        y={172}
        textAnchor="middle"
        className="fill-slate-400 font-mono text-[9.5px] dark:fill-slate-500"
      >
        held on disk until admitted
      </text>

      {/* Ready queue */}
      <rect
        x={340}
        y={228}
        width={280}
        height={120}
        rx={6}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={480}
        y={266}
        textAnchor="middle"
        className="fill-slate-900 text-[13.5px] font-bold dark:fill-slate-100"
      >
        Ready queue
      </text>
      <text
        x={480}
        y={288}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400"
      >
        in main memory
      </text>
      <text
        x={480}
        y={310}
        textAnchor="middle"
        className="fill-slate-400 font-mono text-[9.5px] dark:fill-slate-500"
      >
        waiting for the CPU
      </text>

      {/* Device queue */}
      <rect
        x={40}
        y={400}
        width={300}
        height={80}
        rx={6}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={190}
        y={432}
        textAnchor="middle"
        className="fill-slate-900 text-[13.5px] font-bold dark:fill-slate-100"
      >
        Device queue
      </text>
      <text
        x={190}
        y={454}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400"
      >
        waiting for I/O
      </text>
      <text
        x={190}
        y={472}
        textAnchor="middle"
        className="fill-slate-400 font-mono text-[9.5px] dark:fill-slate-500"
      >
        one queue per device
      </text>

      {/* CPU */}
      <rect
        x={760}
        y={248}
        width={160}
        height={80}
        rx={6}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={840}
        y={284}
        textAnchor="middle"
        className="fill-slate-900 text-[14px] font-bold dark:fill-slate-100"
      >
        CPU
      </text>
      <text
        x={840}
        y={304}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        runs one process at a time
      </text>

      {/* Job -> Ready (long-term scheduler) */}
      <Arrow d="M190,192 V212 H400 V226" uid={uid} tone="indigo" />
      <text
        x={300}
        y={204}
        textAnchor="middle"
        className="fill-indigo-600 font-mono text-[10.5px] font-bold dark:fill-indigo-300"
      >
        long-term scheduler
      </text>

      {/* Ready -> CPU (short-term scheduler / dispatcher) */}
      <Arrow d="M620,288 H758" uid={uid} tone="indigo" />
      <text
        x={689}
        y={264}
        textAnchor="middle"
        className="fill-indigo-600 font-mono text-[10.5px] font-bold dark:fill-indigo-300"
      >
        short-term scheduler
      </text>
      <text
        x={689}
        y={278}
        textAnchor="middle"
        className="fill-indigo-600 font-mono text-[10.5px] font-bold dark:fill-indigo-300"
      >
        (dispatcher)
      </text>

      {/* CPU -> Ready (interrupt / quantum expired) */}
      <Arrow
        d="M840,328 V400 H660 V310 H624"
        uid={uid}
        tone="rose"
      />
      <text
        x={750}
        y={420}
        textAnchor="middle"
        className="fill-rose-600 font-mono text-[10.5px] font-bold dark:fill-rose-300"
      >
        interrupt / quantum expired
      </text>

      {/* Ready -> Device (I/O request) */}
      <Arrow d="M350,330 H300 V398" uid={uid} tone="sky" />
      <text
        x={290}
        y={372}
        textAnchor="end"
        className="fill-sky-600 font-mono text-[10.5px] font-bold dark:fill-sky-300"
      >
        I/O request
      </text>

      {/* Device -> Ready (I/O completion) */}
      <Arrow d="M240,400 V386 H470 V350" uid={uid} tone="emerald" />
      <text
        x={355}
        y={378}
        textAnchor="middle"
        className="fill-emerald-600 font-mono text-[10.5px] font-bold dark:fill-emerald-300"
      >
        I/O completion
      </text>

      {/* Device queue self-loop */}
      <Arrow
        d="M120,482 C104,524 200,524 178,484"
        uid={uid}
        tone="slate"
        width={1.6}
      />
      <text
        x={150}
        y={540}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[10.5px] dark:fill-slate-400"
      >
        multiple processes queue per device
      </text>

      {/* Small side note */}
      <text
        x={920}
        y={456}
        textAnchor="end"
        className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
      >
        each device has its own queue
      </text>

      <FigureCaption>
        Process-scheduling queues and the schedulers that move processes between
        them.
      </FigureCaption>
    </svg>
  );
}
