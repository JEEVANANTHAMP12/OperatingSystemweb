import { Arrow, Defs, Grid, FigureLabel, FigureCaption } from "./primitives";

/**
 * Memory-management figures in the shared lesson-diagram style:
 * address translation with a TLB, demand-paging fault handling,
 * and thrashing with the working-set model.
 */

export function AddressTranslation() {
  const uid = "addr";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Virtual address translated through the TLB and the page table into a physical address</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>ADDRESS TRANSLATION · VIRTUAL ADDRESS (32-BIT) → PHYSICAL ADDRESS</FigureLabel>

      {/* Virtual address split into p and d */}
      <rect x={32} y={96} width={216} height={136} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={44} y={118} className="fill-slate-700 font-mono text-[10px] font-bold dark:fill-slate-300">Virtual address</text>
      <text x={236} y={118} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] font-bold dark:fill-slate-400">32-bit</text>
      <rect x={44} y={128} width={192} height={46} rx={4} strokeWidth={1.5} className="fill-violet-50 stroke-violet-500 dark:fill-violet-950/50 dark:stroke-violet-400" />
      <text x={140} y={157} textAnchor="middle" className="fill-violet-900 font-mono text-[11.5px] font-bold dark:fill-violet-200">p · page number</text>
      <rect x={44} y={182} width={192} height={42} rx={4} strokeWidth={1.5} className="fill-sky-50 stroke-sky-500 dark:fill-sky-950/50 dark:stroke-sky-400" />
      <text x={140} y={208} textAnchor="middle" className="fill-sky-900 font-mono text-[11.5px] font-bold dark:fill-sky-200">d · page offset</text>

      {/* TLB: checked first on every translation */}
      <rect x={400} y={76} width={220} height={104} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={400} y={76} width={220} height={26} rx={6} className="fill-amber-500/12 dark:fill-amber-500/15" />
      <text x={510} y={94} textAnchor="middle" className="fill-amber-900 font-mono text-[10.5px] font-bold dark:fill-amber-200">TLB (associative cache)</text>
      <text x={416} y={122} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">VPN    |  frame  |  V</text>
      <line x1={412} y1={128} x2={608} y2={128} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-700" />
      <text x={416} y={148} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x1A2  |  0x07C   |  1</text>
      <text x={416} y={166} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x3F0  |  0x041   |  1</text>

      {/* Page table in memory, addressed via the PTBR */}
      <rect x={400} y={272} width={300} height={158} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={400} y={272} width={300} height={26} rx={6} className="fill-violet-500/12 dark:fill-violet-500/15" />
      <text x={550} y={290} textAnchor="middle" className="fill-violet-900 font-mono text-[10.5px] font-bold dark:fill-violet-200">Page table (in memory)</text>
      <text x={416} y={316} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">VPN</text>
      <text x={530} y={316} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">frame</text>
      <text x={656} y={316} className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400">V</text>
      <line x1={412} y1={322} x2={688} y2={322} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-700" />
      <text x={416} y={344} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x001</text>
      <text x={530} y={344} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x0A4</text>
      <text x={656} y={344} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">1</text>
      <text x={416} y={368} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x002</text>
      <text x={530} y={368} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">0x0B1</text>
      <text x={656} y={368} className="fill-slate-700 font-mono text-[9.5px] dark:fill-slate-300">1</text>
      <text x={416} y={392} className="fill-rose-700 font-mono text-[9.5px] font-bold dark:fill-rose-300">0x003</text>
      <text x={530} y={392} className="fill-rose-700 font-mono text-[9.5px] font-bold dark:fill-rose-300">— (swap)</text>
      <text x={656} y={392} className="fill-rose-700 font-mono text-[9.5px] font-bold dark:fill-rose-300">0</text>
      <text x={416} y={420} className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">page-table base register (PTBR)</text>

      {/* Physical address: f concatenated with d */}
      <rect x={744} y={140} width={192} height={124} rx={6} strokeWidth={1.5} className="fill-white stroke-emerald-600 dark:fill-slate-900 dark:stroke-emerald-500" />
      <text x={756} y={162} className="fill-emerald-800 font-mono text-[10px] font-bold dark:fill-emerald-300">Physical address</text>
      <rect x={756} y={174} width={84} height={56} rx={4} strokeWidth={1.5} className="fill-emerald-50 stroke-emerald-600 dark:fill-emerald-950/50 dark:stroke-emerald-400" />
      <text x={798} y={200} textAnchor="middle" className="fill-emerald-900 font-mono text-[14px] font-bold dark:fill-emerald-200">f</text>
      <text x={798} y={219} textAnchor="middle" className="fill-emerald-700 font-mono text-[9px] dark:fill-emerald-300">frame</text>
      <rect x={846} y={174} width={78} height={56} rx={4} strokeWidth={1.5} className="fill-sky-50 stroke-sky-500 dark:fill-sky-950/50 dark:stroke-sky-400" />
      <text x={885} y={200} textAnchor="middle" className="fill-sky-900 font-mono text-[14px] font-bold dark:fill-sky-200">d</text>
      <text x={885} y={219} textAnchor="middle" className="fill-sky-700 font-mono text-[9px] dark:fill-sky-300">offset</text>
      <text x={840} y={252} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px] dark:fill-slate-400">f ∥ d = physical address</text>

      {/* Translation flow */}
      <Arrow d="M236,151 H300 V128 H398" uid={uid} tone="violet" label="TLB lookup" lx={350} ly={120} />
      <Arrow d="M236,167 H320 V340 H398" uid={uid} tone="indigo" label="TLB miss" lx={312} ly={300} anchor="end" />
      <Arrow d="M620,128 H706 V172 H742" uid={uid} tone="emerald" label="frame number f" lx={682} ly={120} />
      <Arrow d="M700,340 H716 V190 H742" uid={uid} tone="emerald" label="frame number f" lx={722} ly={302} anchor="start" />
      <Arrow d="M550,430 V472" uid={uid} tone="rose" label="V = 0 → page fault → OS" lx={566} ly={452} anchor="start" />

      <FigureCaption>TLB hit ~1 ns · miss walks the page table · f ∥ d forms the physical address</FigureCaption>
    </svg>
  );
}

export function DemandPaging() {
  const uid = "dpg";
  const steps = [
    { n: "1", title: "Trap to OS", sub: "invalid page referenced", hint: "hardware trap · faulting PC saved", x: 40, y: 96 },
    { n: "2", title: "Check the address", sub: "is it a real access error?", hint: "not an error → kill the process", x: 355, y: 96 },
    { n: "3", title: "Find a free frame", sub: "from free-frame list", hint: "list empty → branch to 3b", x: 670, y: 96 },
    { n: "4", title: "Read page from disk", sub: "schedule the disk I/O", hint: "process blocks until I/O completes", x: 40, y: 312 },
    { n: "5", title: "Reset the PTE", sub: "V = 1, frame set", hint: "update the TLB as well", x: 355, y: 312 },
    { n: "6", title: "Restart the instruction", sub: "re-execute the faulting instruction", hint: "resume as if nothing happened", x: 670, y: 312 },
  ];
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Six-step sequence the operating system follows to handle a page fault</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>DEMAND PAGING · PAGE-FAULT HANDLING SEQUENCE</FigureLabel>

      {steps.map((s) => (
        <g key={s.n}>
          <rect x={s.x} y={s.y} width={250} height={110} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <rect x={s.x + 14} y={s.y + 16} width={34} height={24} rx={5} strokeWidth={1.5} className="fill-indigo-50 stroke-indigo-500 dark:fill-indigo-950/50 dark:stroke-indigo-400" />
          <text x={s.x + 31} y={s.y + 33} textAnchor="middle" className="fill-indigo-700 font-mono text-[12px] font-bold dark:fill-indigo-300">{s.n}</text>
          <text x={s.x + 58} y={s.y + 33} className="fill-slate-900 font-mono text-[11.5px] font-bold dark:fill-slate-100">{s.title}</text>
          <line x1={s.x + 14} y1={s.y + 54} x2={s.x + 236} y2={s.y + 54} strokeWidth={1} className="stroke-slate-200 dark:stroke-slate-700" />
          <text x={s.x + 14} y={s.y + 76} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">{s.sub}</text>
          <text x={s.x + 14} y={s.y + 96} className="fill-slate-500 font-mono text-[8.5px] dark:fill-slate-400">{s.hint}</text>
        </g>
      ))}

      {/* Side branch: no free frame, so a victim is selected */}
      <rect x={670} y={232} width={250} height={56} rx={6} strokeWidth={1.5} className="fill-white stroke-rose-400 dark:fill-slate-900 dark:stroke-rose-500" />
      <text x={686} y={256} className="fill-rose-700 font-mono text-[11.5px] font-bold dark:fill-rose-300">3b. Select a victim</text>
      <text x={686} y={276} className="fill-slate-500 font-mono text-[8.5px] dark:fill-slate-400">replace / evict, maybe write back dirty page</text>

      {/* Flow arrows, in order */}
      <Arrow d="M290,151 H351" uid={uid} tone="indigo" />
      <Arrow d="M605,151 H665" uid={uid} tone="indigo" />
      <Arrow d="M670,151 H637 V260 H165 V312" uid={uid} tone="indigo" />
      <Arrow d="M290,367 H351" uid={uid} tone="indigo" />
      <Arrow d="M605,367 H665" uid={uid} tone="indigo" />
      <Arrow d="M795,206 V230" uid={uid} tone="rose" label="no free frame" lx={812} ly={222} anchor="start" dashed />
      <Arrow d="M745,232 V208" uid={uid} tone="rose" label="frame freed" lx={730} ly={222} anchor="end" />

      <FigureCaption>demand paging: a page is loaded only when it is actually referenced</FigureCaption>
    </svg>
  );
}

export function ThrashingCurve() {
  const uid = "thr";
  const pages = ["p1", "p2", "p3", "p4", "p5", "p6", "p7"];
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>CPU utilization versus degree of multiprogramming, and the working-set model</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>THRASHING · DEGREE OF MULTIPROGRAMMING AND THE WORKING-SET MODEL</FigureLabel>

      {/* Axes */}
      <Arrow d="M100,400 H464" uid={uid} tone="slate" />
      <Arrow d="M100,400 V106" uid={uid} tone="slate" />
      {[176, 252, 328, 404].map((x) => (
        <line key={x} x1={x} y1={400} x2={x} y2={406} strokeWidth={1} className="stroke-slate-400 dark:stroke-slate-500" />
      ))}
      {[138, 270].map((y) => (
        <line key={y} x1={94} y1={y} x2={100} y2={y} strokeWidth={1} className="stroke-slate-400 dark:stroke-slate-500" />
      ))}
      <text x={92} y={142} textAnchor="end" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">100%</text>
      <text x={92} y={274} textAnchor="end" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">50%</text>
      <text x={92} y={404} textAnchor="end" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">0</text>
      <text x={54} y={253} textAnchor="middle" transform="rotate(-90 54 253)" className="fill-slate-600 font-mono text-[10.5px] font-bold dark:fill-slate-300">CPU utilization</text>
      <text x={282} y={428} textAnchor="middle" className="fill-slate-600 font-mono text-[10.5px] font-bold dark:fill-slate-300">degree of multiprogramming</text>

      {/* CPU utilization: rises, plateaus, then crashes */}
      <path d="M104,386 C146,370 178,306 214,240 C248,178 288,146 332,140 C368,135 394,142 412,158 L452,392" fill="none" strokeWidth={2.4} strokeLinecap="round" className="stroke-indigo-600 dark:stroke-indigo-400" />
      <text x={300} y={124} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">plateau: everything fits in memory</text>

      {/* Paging rate stays low, then shoots up */}
      <path d="M104,396 C190,394 280,388 344,368 C384,354 414,300 448,176" fill="none" strokeWidth={2} strokeDasharray="7 5" className="stroke-rose-500 dark:stroke-rose-400" />
      <text x={300} y={376} textAnchor="middle" className="fill-rose-600 font-mono text-[9.5px] font-bold dark:fill-rose-400">paging rate</text>

      {/* Where the crash begins */}
      <path d="M412,110 V400" fill="none" strokeWidth={1.6} strokeDasharray="6 5" className="stroke-rose-500 dark:stroke-rose-400" />
      <text x={412} y={100} textAnchor="middle" className="fill-rose-600 font-mono text-[10px] font-bold dark:fill-rose-400">thrashing begins</text>
      <text x={280} y={456} textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">
        each process needs more frames than available
        <tspan className="fill-rose-600 font-bold dark:fill-rose-400"> → page faults dominate</tspan>
      </text>

      {/* Working-set model: page-reference strip over time */}
      <text x={508} y={78} className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">Working-set model</text>
      <text x={508} y={98} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">pages touched inside a sliding window Δ</text>
      {pages.map((p, i) => {
        const x = 508 + i * 60;
        const inA = i <= 3;
        const inB = i >= 5;
        const box = inA
          ? "fill-indigo-50 stroke-indigo-500 dark:fill-indigo-950/50 dark:stroke-indigo-400"
          : inB
            ? "fill-sky-50 stroke-sky-500 dark:fill-sky-950/50 dark:stroke-sky-400"
            : "fill-slate-100 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-500";
        const label = inA
          ? "fill-indigo-900 dark:fill-indigo-200"
          : inB
            ? "fill-sky-900 dark:fill-sky-200"
            : "fill-slate-600 dark:fill-slate-300";
        return (
          <g key={p}>
            <rect x={x} y={128} width={56} height={44} rx={4} strokeWidth={1.5} className={box} />
            <text x={x + 28} y={155} textAnchor="middle" className={`${label} font-mono text-[11px] font-bold`}>{p}</text>
          </g>
        );
      })}
      <rect x={502} y={118} width={248} height={62} rx={6} fill="none" strokeWidth={1.8} strokeDasharray="6 5" className="stroke-indigo-600 dark:stroke-indigo-400" />
      <text x={626} y={112} textAnchor="middle" className="fill-indigo-700 font-mono text-[11px] font-bold dark:fill-indigo-300">W(t, Δ)</text>
      <rect x={802} y={118} width={128} height={62} rx={6} fill="none" strokeWidth={1.8} strokeDasharray="6 5" className="stroke-sky-600 dark:stroke-sky-400" />
      <text x={866} y={112} textAnchor="middle" className="fill-sky-700 font-mono text-[11px] font-bold dark:fill-sky-300">W(t+Δ, Δ)</text>
      <text x={626} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">working set = {"{p1 … p4}"}</text>
      <text x={866} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">{"{p6, p7}"}</text>
      <Arrow d="M508,214 H918" uid={uid} tone="slate" label="time" lx={914} ly={234} anchor="end" />

      {/* Rules panel */}
      <rect x={504} y={248} width={430} height={170} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={504} y={248} width={430} height={26} rx={6} className="fill-indigo-500/12 dark:fill-indigo-500/15" />
      <text x={719} y={266} textAnchor="middle" className="fill-indigo-900 font-mono text-[10.5px] font-bold dark:fill-indigo-200">HOW THE OS USES W(t, Δ)</text>
      <text x={520} y={300} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">W(t, Δ) = distinct pages referenced in the last Δ time units</text>
      <text x={520} y={324} className="fill-slate-800 font-mono text-[9.5px] font-bold dark:fill-slate-100">Σ working-set sizes &gt; frames ⇒ replace/stop a process</text>
      <text x={520} y={348} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">a process missing its working set faults constantly</text>
      <text x={520} y={372} className="fill-rose-600 font-mono text-[9.5px] font-bold dark:fill-rose-400">more faults than it can absorb ⇒ it thrashes</text>
      <text x={520} y={396} className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">Δ trades accuracy for space: bigger Δ ⇒ more frames held</text>

      <FigureCaption>keep the working set of every process in memory or the system thrashes</FigureCaption>
    </svg>
  );
}
