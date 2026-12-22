import { Arrow, Defs, Grid, FigureLabel, FigureCaption } from "./primitives";

/* -------------------------------------------------------------------------- */
/* 1. Canonical five-state process transition diagram                          */
/* -------------------------------------------------------------------------- */

export function ProcessStateMachine() {
  const uid = "proc";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Five-state process transition diagram</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>PROCESS STATES · 5-STATE TRANSITION DIAGRAM</FigureLabel>

      {/* State boxes */}
      <g>
        <rect x={70} y={70} width={150} height={70} rx={8} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={145} y={111} textAnchor="middle" className="fill-slate-900 text-[15px] font-bold dark:fill-slate-100">New</text>
      </g>
      <g>
        <rect x={330} y={250} width={150} height={70} rx={8} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={405} y={291} textAnchor="middle" className="fill-slate-900 text-[15px] font-bold dark:fill-slate-100">Ready</text>
      </g>
      <g>
        <rect x={620} y={250} width={150} height={70} rx={8} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={695} y={291} textAnchor="middle" className="fill-slate-900 text-[15px] font-bold dark:fill-slate-100">Running</text>
      </g>
      <g>
        <rect x={70} y={430} width={150} height={70} rx={8} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={145} y={462} textAnchor="middle" className="fill-slate-900 text-[15px] font-bold dark:fill-slate-100">Waiting</text>
        <text x={145} y={482} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">blocked / I/O</text>
      </g>
      <g>
        <rect x={640} y={450} width={160} height={70} rx={8} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={720} y={491} textAnchor="middle" className="fill-slate-900 text-[15px] font-bold dark:fill-slate-100">Terminated</text>
      </g>

      {/* Transitions */}
      <Arrow d="M220,105 C270,105 285,285 328,285" uid={uid} tone="indigo" label="admitted" lx={250} ly={180} anchor="end" />
      <Arrow d="M480,285 H618" uid={uid} tone="sky" label="scheduler dispatch" lx={549} ly={274} />
      <Arrow d="M690,250 C690,195 450,195 445,248" uid={uid} tone="amber" label="interrupt" lx={567} ly={205} />
      <Arrow d="M700,320 C600,400 400,415 155,431" uid={uid} tone="violet" label="I/O or event wait" lx={452} ly={430} />
      <Arrow d="M222,455 C270,400 305,335 352,322" uid={uid} tone="emerald" label="I/O or event completion" lx={228} ly={372} anchor="end" />
      <Arrow d="M660,450 C645,420 635,360 632,322" uid={uid} tone="rose" label="exit" lx={612} ly={405} anchor="end" />

      {/* Small note bottom-right */}
      <text x={936} y={545} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
        the short-term scheduler picks from Ready
      </text>

      <FigureCaption>Five-state process model: admitted, dispatched, interrupted, blocked, resumed, exited</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Monitor with condition variables                                         */
/* -------------------------------------------------------------------------- */

export function MonitorFigure() {
  const uid = "mon";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Monitor with entry queue and condition variables</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>SYNCHRONIZATION · MONITOR WITH CONDITION VARIABLES</FigureLabel>

      {/* External process */}
      <circle cx={58} cy={154} r={20} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={58} y={159} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">P</text>

      {/* Monitor shell + header strip */}
      <rect x={100} y={64} width={820} height={430} rx={10} strokeWidth={1.6} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <line x1={100} y1={96} x2={920} y2={96} strokeWidth={1.4} className="stroke-slate-400 dark:stroke-slate-600" />
      <text x={510} y={86} textAnchor="middle" className="fill-slate-900 text-[14px] font-bold dark:fill-slate-100">Monitor</text>

      {/* Entry queue */}
      <rect x={124} y={116} width={180} height={76} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={214} y={134} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] font-bold tracking-[0.1em] dark:fill-slate-400">ENTRY QUEUE</text>
      <rect x={136} y={144} width={70} height={36} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={171} y={167} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">P1</text>
      <rect x={216} y={144} width={70} height={36} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={251} y={167} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">P2</text>

      {/* Shared variables */}
      <rect x={430} y={116} width={160} height={64} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={510} y={143} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">Shared variables</text>
      <text x={510} y={163} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">monitor data</text>

      {/* Procedure boxes */}
      <rect x={124} y={240} width={240} height={110} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={244} y={270} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">procedure A</text>
      <text x={244} y={300} textAnchor="middle" className="fill-slate-500 font-mono text-[11px] dark:fill-slate-400">wait(x)</text>
      <rect x={400} y={240} width={240} height={110} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={520} y={270} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">procedure B</text>
      <text x={520} y={300} textAnchor="middle" className="fill-slate-500 font-mono text-[11px] dark:fill-slate-400">signal(y)</text>

      {/* Condition-variable queue columns */}
      <rect x={680} y={116} width={104} height={140} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={732} y={136} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">condition x</text>
      <rect x={692} y={148} width={80} height={30} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={732} y={168} textAnchor="middle" className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400">x.wait</text>
      <rect x={692} y={196} width={80} height={30} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={732} y={216} textAnchor="middle" className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400">x.signal</text>
      <text x={732} y={244} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">waiting on x</text>

      <rect x={800} y={116} width={104} height={140} rx={6} strokeWidth={1.4} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={852} y={136} textAnchor="middle" className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">condition y</text>
      <rect x={812} y={148} width={80} height={30} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={852} y={168} textAnchor="middle" className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400">y.wait</text>
      <rect x={812} y={196} width={80} height={30} rx={4} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={852} y={216} textAnchor="middle" className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400">y.signal</text>
      <text x={852} y={244} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">waiting on y</text>

      {/* Arrows */}
      <Arrow d="M78,154 H122" uid={uid} tone="indigo" label="enter" lx={96} ly={126} anchor="end" />
      <Arrow d="M214,192 V236" uid={uid} tone="sky" label="acquire mutex" lx={224} ly={214} anchor="start" />
      <Arrow d="M340,240 C340,214 380,208 440,206 L620,206 C650,206 664,190 686,176" uid={uid} tone="amber" label="condition false → wait" lx={375} ly={196} anchor="middle" />
      <Arrow d="M692,211 C650,226 620,234 560,234 L440,234 C380,234 330,230 302,222 C290,218 284,210 281,198" uid={uid} tone="rose" label="signal wakes" lx={560} ly={226} />

      <text x={510} y={524} textAnchor="middle" className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400">
        the monitor&apos;s lock guarantees only one process inside at a time
      </text>

      <FigureCaption>Monitor: entry queue, mutual exclusion, and condition queues x and y</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Resource-allocation graph with a deadlock cycle                         */
/* -------------------------------------------------------------------------- */

export function ResourceAllocationGraph() {
  const uid = "rag";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Resource-allocation graph containing a deadlock cycle</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>DEADLOCK · RESOURCE ALLOCATION GRAPH</FigureLabel>

      {/* Resource nodes (rectangles with instance dots) */}
      <g>
        <rect x={420} y={60} width={110} height={60} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={475} y={84} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">R1</text>
        <circle cx={475} cy={103} r={8} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      </g>
      <g>
        <rect x={790} y={140} width={110} height={60} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={845} y={164} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">R2</text>
        <circle cx={845} cy={183} r={8} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      </g>
      <g>
        <rect x={90} y={430} width={110} height={60} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={145} y={454} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">R3</text>
        <circle cx={145} cy={473} r={8} strokeWidth={1.2} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      </g>

      {/* Process nodes */}
      <g>
        <circle cx={200} cy={230} r={30} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={200} y={235} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">P1</text>
      </g>
      <g>
        <circle cx={620} cy={200} r={30} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={620} y={205} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">P2</text>
      </g>
      <g>
        <circle cx={430} cy={470} r={30} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
        <text x={430} y={475} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">P3</text>
      </g>

      {/* Cycle edges (rose): P1 → R2 → P2 → R1 → P1 */}
      <Arrow d="M200,200 C205,170 220,152 250,150 L770,150 C812,150 836,146 846,141" uid={uid} tone="rose" width={2.2} />
      <Arrow d="M790,170 C742,178 700,188 650,195" uid={uid} tone="rose" width={2.2} />
      <Arrow d="M610,172 C588,142 564,108 527,96" uid={uid} tone="rose" width={2.2} />
      <Arrow d="M420,105 C370,90 295,125 226,214" uid={uid} tone="rose" width={2.2} />

      {/* Non-cycle edge */}
      <Arrow d="M200,462 C270,464 340,468 399,470" uid={uid} tone="slate" />

      {/* Cycle callout */}
      <text x={430} y={330} textAnchor="middle" className="fill-rose-600 text-[13px] font-bold dark:fill-rose-400">
        cycle ⇒ deadlock (single-instance resources)
      </text>

      {/* Legend top-right */}
      <g>
        <Arrow d="M710,55 H736" uid={uid} tone="slate" />
        <text x={744} y={59} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400">request edge</text>
        <Arrow d="M736,81 H710" uid={uid} tone="slate" />
        <text x={744} y={85} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-400">assignment edge</text>
      </g>

      <text x={430} y={522} textAnchor="middle" className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400">
        P3 not involved
      </text>

      <FigureCaption>Resource-allocation graph: a cycle over single-instance resources implies deadlock</FigureCaption>
    </svg>
  );
}
