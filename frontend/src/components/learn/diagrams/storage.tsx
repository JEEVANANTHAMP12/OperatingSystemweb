import {
  Arrow,
  Defs,
  FigureCaption,
  FigureLabel,
  Grid,
} from "./primitives";

/* -------------------------------------------------------------------------- */
/* 1. File-system layered structure (application programs down to devices)     */
/* -------------------------------------------------------------------------- */

export function FileSystemLayout() {
  const uid = "fs";
  const bands = [
    { y: 62, title: "Application programs", note: "", bar: "stroke-slate-600" },
    {
      y: 130,
      title: "Logical file system",
      note: "directories · path → i-node",
      bar: "stroke-indigo-600",
    },
    {
      y: 198,
      title: "File-organization module",
      note: "logical block → physical block",
      bar: "stroke-sky-600",
    },
    {
      y: 266,
      title: "Basic file system",
      note: "file blocks &amp; free-space map",
      bar: "stroke-emerald-600",
    },
    {
      y: 334,
      title: "I/O control",
      note: "device drivers · read/write commands",
      bar: "stroke-amber-600",
    },
    {
      y: 402,
      title: "Devices",
      note: "disk / tape controllers",
      bar: "stroke-violet-600",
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
        File-System Layered Structure from Application Programs Down to Devices
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>FILE-SYSTEM LAYERS · LOGICAL → PHYSICAL I/O</FigureLabel>

      {/* Left-side request / response arrows */}
      <Arrow d="M76,76 V456" uid={uid} tone="slate" label="read(fd, …)" lx={84} ly={64} anchor="start" />
      <Arrow d="M146,456 V76" uid={uid} tone="emerald" label="data + status" lx={76} ly={488} anchor="start" />

      {/* Stacked layers */}
      {bands.map((b) => (
        <g key={b.title}>
          <rect
            x={180}
            y={b.y}
            width={420}
            height={58}
            rx={6}
            strokeWidth={1.5}
            className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
          />
          <line
            x1={182}
            y1={b.y + 3}
            x2={182}
            y2={b.y + 55}
            strokeWidth={5}
            className={b.bar}
          />
          <text
            x={390}
            y={b.y + 34}
            textAnchor="middle"
            className="fill-slate-900 font-mono text-[12.5px] font-bold dark:fill-slate-100"
          >
            {b.title}
          </text>
          {b.note ? (
            <text
              x={612}
              y={b.y + 34}
              className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
            >
              {b.note}
            </text>
          ) : null}
        </g>
      ))}

      {/* i-node side-box, wired to the logical layer */}
      <rect
        x={790}
        y={144}
        width={146}
        height={68}
        rx={5}
        strokeWidth={1.5}
        className="fill-white stroke-violet-600 dark:fill-slate-900 dark:stroke-violet-400"
      />
      <text
        x={800}
        y={164}
        className="fill-violet-900 font-mono text-[10.5px] font-bold dark:fill-violet-200"
      >
        i-node
      </text>
      <text
        x={800}
        y={182}
        className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300"
      >
        mode · uid · size
      </text>
      <text
        x={800}
        y={198}
        className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300"
      >
        pointers → blocks
      </text>
      <Arrow d="M602,176 H786" uid={uid} tone="violet" />

      {/* Disk-block strip, wired to the devices layer */}
      <rect
        x={790}
        y={412}
        width={146}
        height={76}
        rx={5}
        strokeWidth={1.5}
        className="fill-white stroke-amber-600 dark:fill-slate-900 dark:stroke-amber-400"
      />
      <text
        x={800}
        y={430}
        className="fill-amber-800 font-mono text-[9.5px] font-bold dark:fill-amber-200"
      >
        DISK BLOCKS 0–7
      </text>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
        const bx = 797 + (n % 4) * 34;
        const by = 436 + Math.floor(n / 4) * 22;
        return (
          <g key={n}>
            <rect
              x={bx}
              y={by}
              width={30}
              height={17}
              rx={2}
              strokeWidth={1}
              className="fill-slate-100 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600"
            />
            <text
              x={bx + 15}
              y={by + 12}
              textAnchor="middle"
              className="fill-slate-600 font-mono text-[8.5px] dark:fill-slate-300"
            >
              {n}
            </text>
          </g>
        );
      })}
      <Arrow d="M602,448 H786" uid={uid} tone="amber" />

      <text
        x={480}
        y={516}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        each layer only talks to the one below — device details stay hidden
      </text>

      <FigureCaption>
        a call travels down the layers; data and status travel back up
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Magnetic disk structure: platters, tracks, sectors, cylinders            */
/* -------------------------------------------------------------------------- */

export function DiskStructure() {
  const uid = "disk";
  const cx = 210;
  const platterYs = [190, 275, 360];
  const rx = 110;
  const ry = 26;

  return (
    <svg
      viewBox="0 0 960 580"
      role="img"
      aria-labelledby={`${uid}-title`}
      className="h-auto w-full font-sans"
    >
      <title id={`${uid}-title`}>
        Magnetic Disk Structure: Platters, Tracks, Sectors and Cylinders
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>
        MAGNETIC DISK · PLATTERS · TRACKS · SECTORS · CYLINDERS
      </FigureLabel>

      <line
        x1={496}
        y1={64}
        x2={496}
        y2={504}
        strokeWidth={1}
        className="stroke-slate-300 dark:stroke-slate-700"
      />

      {/* ---------------- LEFT: side view of the platter stack ---------------- */}
      <text
        x={210}
        y={116}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] font-bold tracking-[0.12em] dark:fill-slate-400"
      >
        PLATTER STACK · SIDE VIEW
      </text>

      {/* spindle (behind the platters) */}
      <line
        x1={cx}
        y1={150}
        x2={cx}
        y2={410}
        strokeWidth={4}
        className="stroke-slate-500 dark:stroke-slate-400"
      />
      <rect
        x={170}
        y={410}
        width={80}
        height={12}
        rx={3}
        className="fill-slate-300 stroke-slate-500 dark:fill-slate-700 dark:stroke-slate-500"
      />

      {/* three platters drawn as flat ellipses with a thickness edge */}
      {platterYs.map((py) => (
        <g key={py}>
          <ellipse
            cx={cx}
            cy={py + 12}
            rx={rx}
            ry={ry}
            className="fill-slate-200 stroke-slate-400 dark:fill-slate-700 dark:stroke-slate-600"
          />
          <ellipse
            cx={cx}
            cy={py}
            rx={rx}
            ry={ry}
            strokeWidth={1.5}
            className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
          />
        </g>
      ))}

      {/* cylinder reference line through every platter */}
      <line
        x1={260}
        y1={150}
        x2={260}
        y2={400}
        strokeWidth={1.6}
        strokeDasharray="7 5"
        className="stroke-indigo-600 dark:stroke-indigo-400"
      />
      <text
        x={272}
        y={147}
        className="fill-indigo-700 font-mono text-[10.5px] font-bold dark:fill-indigo-300"
      >
        cylinder
      </text>
      <text
        x={272}
        y={163}
        className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400"
      >
        all heads at the same track
      </text>

      {/* actuator arm + read-write head on the top platter */}
      <rect
        x={440}
        y={136}
        width={48}
        height={30}
        rx={4}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <line
        x1={440}
        y1={176}
        x2={302}
        y2={196}
        strokeWidth={5}
        strokeLinecap="round"
        className="stroke-slate-500 dark:stroke-slate-400"
      />
      <circle cx={298} cy={198} r={6} className="fill-rose-600 dark:fill-rose-400" />
      <text
        x={400}
        y={206}
        className="fill-slate-700 font-mono text-[10.5px] font-bold dark:fill-slate-200"
      >
        arm
      </text>
      <line
        x1={306}
        y1={204}
        x2={326}
        y2={214}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-500"
      />
      <text
        x={330}
        y={218}
        className="fill-slate-700 font-mono text-[10.5px] font-bold dark:fill-slate-200"
      >
        head
      </text>

      {/* platter + spindle labels */}
      <line
        x1={88}
        y1={275}
        x2={98}
        y2={275}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-500"
      />
      <text
        x={44}
        y={279}
        className="fill-slate-700 font-mono text-[10.5px] font-bold dark:fill-slate-200"
      >
        platter
      </text>
      <text
        x={210}
        y={436}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400"
      >
        spindle
      </text>

      {/* ---------------- RIGHT: single platter, face-on ---------------- */}
      <text
        x={720}
        y={104}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] font-bold tracking-[0.12em] dark:fill-slate-400"
      >
        PLATTER · TOP VIEW
      </text>

      <circle
        cx={720}
        cy={280}
        r={150}
        strokeWidth={1.5}
        className="fill-slate-100 stroke-slate-500 dark:fill-slate-800 dark:stroke-slate-500"
      />
      {[130, 100, 70, 40].map((r) => (
        <circle
          key={r}
          cx={720}
          cy={280}
          r={r}
          strokeWidth={1}
          fill="none"
          className="stroke-slate-400 dark:stroke-slate-600"
        />
      ))}

      {/* sector wedge + dividing radii */}
      <path
        d="M720,280 L795,150.1 A150,150 0 0 1 860.9,228.7 Z"
        strokeWidth={1.4}
        className="fill-amber-500/20 stroke-amber-600 dark:fill-amber-500/15 dark:stroke-amber-400"
      />
      <line
        x1={720}
        y1={280}
        x2={795}
        y2={150.1}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-600"
      />
      <line
        x1={720}
        y1={280}
        x2={860.9}
        y2={228.7}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-600"
      />
      <line
        x1={720}
        y1={280}
        x2={849.9}
        y2={355}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-600"
      />
      <line
        x1={720}
        y1={280}
        x2={590.1}
        y2={355}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-600"
      />

      {/* hub */}
      <circle
        cx={720}
        cy={280}
        r={18}
        strokeWidth={1.5}
        className="fill-slate-400 stroke-slate-600 dark:fill-slate-600 dark:stroke-slate-400"
      />
      <text
        x={720}
        y={318}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[9.5px] font-bold dark:fill-slate-300"
      >
        hub
      </text>

      {/* rotation direction */}
      <Arrow
        d="M620.4,337.5 A115,115 0 0 1 606.8,260"
        uid={uid}
        tone="sky"
        label="spin"
        lx={590}
        ly={310}
        anchor="end"
      />

      {/* track leader */}
      <line
        x1={675.5}
        y1={157.8}
        x2={650}
        y2={132}
        strokeWidth={1}
        className="stroke-slate-400 dark:stroke-slate-500"
      />
      <text
        x={646}
        y={128}
        textAnchor="end"
        className="fill-slate-700 font-mono text-[10.5px] font-bold dark:fill-slate-200"
      >
        track
      </text>

      {/* sector leader */}
      <line
        x1={834.9}
        y1={183.6}
        x2={856}
        y2={166}
        strokeWidth={1}
        className="stroke-amber-600 dark:stroke-amber-400"
      />
      <text
        x={860}
        y={162}
        className="fill-amber-700 font-mono text-[10.5px] font-bold dark:fill-amber-300"
      >
        sector
      </text>

      {/* block = 1 sector bracket */}
      <path
        d="M640,452 L640,462 L800,462 L800,452"
        fill="none"
        strokeWidth={1.4}
        className="stroke-slate-500 dark:stroke-slate-400"
      />
      <text
        x={720}
        y={482}
        textAnchor="middle"
        className="fill-slate-600 font-mono text-[10px] font-bold dark:fill-slate-300"
      >
        block = 1 sector (e.g. 512 B)
      </text>

      <FigureCaption>
        disk access = seek (arm) + rotational latency (platter spin) + transfer
      </FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. RAID levels compared row by row                                         */
/* -------------------------------------------------------------------------- */

export function RaidLevels() {
  const uid = "raid";
  const colX = [278, 403, 528, 653];
  const chip: Record<string, { fill: string; stroke: string; text: string }> = {
    sky: {
      fill: "fill-sky-500/20",
      stroke: "stroke-sky-600",
      text: "fill-sky-700 dark:fill-sky-300",
    },
    emerald: {
      fill: "fill-emerald-500/20",
      stroke: "stroke-emerald-600",
      text: "fill-emerald-700 dark:fill-emerald-300",
    },
    amber: {
      fill: "fill-amber-500/20",
      stroke: "stroke-amber-600",
      text: "fill-amber-700 dark:fill-amber-300",
    },
    violet: {
      fill: "fill-violet-500/20",
      stroke: "stroke-violet-600",
      text: "fill-violet-700 dark:fill-violet-300",
    },
  };
  const rows = [
    {
      y: 90,
      label: "RAID 0 — striping",
      note: "no redundancy ✗",
      pairs: "",
      stripe: false,
      cells: [
        { t: "D0", c: "sky" },
        { t: "D1", c: "sky" },
        { t: "D2", c: "sky" },
        { t: "D3", c: "sky" },
      ],
    },
    {
      y: 190,
      label: "RAID 1 — mirroring",
      note: "100% space overhead, survives one disk ✓",
      pairs: "stroke-emerald-600 dark:stroke-emerald-400",
      stripe: false,
      cells: [
        { t: "D0", c: "emerald" },
        { t: "D0", c: "emerald" },
        { t: "D1", c: "emerald" },
        { t: "D1", c: "emerald" },
      ],
    },
    {
      y: 290,
      label: "RAID 5 — distributed parity",
      note: "parity rotates across disks ✓ survives one disk",
      pairs: "",
      stripe: false,
      cells: [
        { t: "D0", c: "sky" },
        { t: "D1", c: "sky" },
        { t: "D2", c: "sky" },
        { t: "P", c: "amber" },
      ],
    },
    {
      y: 390,
      label: "RAID 1+0 — mirrored stripes",
      note: "best of both, expensive",
      pairs: "stroke-violet-600 dark:stroke-violet-400",
      stripe: true,
      cells: [
        { t: "D0", c: "violet" },
        { t: "D0", c: "violet" },
        { t: "D1", c: "violet" },
        { t: "D1", c: "violet" },
      ],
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
        RAID Levels 0, 1, 5 and 1+0 Compared Across Four Disks
      </title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>
        RAID LEVELS · STRIPING · MIRRORING · DISTRIBUTED PARITY
      </FigureLabel>

      {/* column header row */}
      <text
        x={36}
        y={76}
        className="fill-slate-500 font-mono text-[9.5px] font-bold tracking-[0.1em] dark:fill-slate-400"
      >
        RAID LEVEL
      </text>
      {[0, 1, 2, 3].map((i) => (
        <text
          key={i}
          x={colX[i] + 48}
          y={76}
          textAnchor="middle"
          className="fill-slate-700 font-mono text-[11px] font-bold dark:fill-slate-200"
        >
          {`Disk ${i}`}
        </text>
      ))}
      <line
        x1={264}
        y1={84}
        x2={764}
        y2={84}
        strokeWidth={1.4}
        className="stroke-slate-400 dark:stroke-slate-600"
      />

      {/* one row per RAID level */}
      {rows.map((r, ri) => (
        <g key={r.label}>
          <text
            x={36}
            y={r.y + 44}
            className="fill-slate-900 font-mono text-[11.5px] font-bold dark:fill-slate-100"
          >
            {r.label}
          </text>

          {r.pairs
            ? [270, 520].map((px) => (
                <rect
                  key={px}
                  x={px}
                  y={r.y + 10}
                  width={237}
                  height={58}
                  rx={6}
                  fill="none"
                  strokeWidth={1.3}
                  strokeDasharray="6 4"
                  className={r.pairs}
                />
              ))
            : null}

          {r.cells.map((cell, i) => {
            const c = chip[cell.c];
            return (
              <g key={`${r.label}-${i}`}>
                <rect
                  x={colX[i]}
                  y={r.y + 16}
                  width={96}
                  height={46}
                  rx={4}
                  strokeWidth={1.4}
                  className={`${c.fill} ${c.stroke}`}
                />
                <text
                  x={colX[i] + 48}
                  y={r.y + 44}
                  textAnchor="middle"
                  className={`font-mono text-[13px] font-bold ${c.text}`}
                >
                  {cell.t}
                </text>
              </g>
            );
          })}

          {r.stripe ? (
            <>
              <Arrow
                d={`M507,${r.y + 39} H519`}
                uid={uid}
                tone="violet"
                width={1.6}
              />
              <text
                x={513}
                y={r.y + 80}
                textAnchor="middle"
                className="fill-violet-700 font-mono text-[9px] font-bold dark:fill-violet-300"
              >
                stripe
              </text>
            </>
          ) : null}

          <text
            x={264}
            y={r.y + 88}
            className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
          >
            {r.note}
          </text>

          {ri < rows.length - 1 ? (
            <line
              x1={36}
              y1={r.y + 98}
              x2={764}
              y2={r.y + 98}
              strokeWidth={1}
              className="stroke-slate-300 dark:stroke-slate-700"
            />
          ) : null}
        </g>
      ))}

      {/* mini legend */}
      <rect
        x={786}
        y={90}
        width={150}
        height={90}
        rx={5}
        strokeWidth={1.5}
        className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600"
      />
      <text
        x={798}
        y={110}
        className="fill-slate-700 font-mono text-[9.5px] font-bold tracking-[0.1em] dark:fill-slate-200"
      >
        LEGEND
      </text>
      <line
        x1={796}
        y1={118}
        x2={926}
        y2={118}
        strokeWidth={1}
        className="stroke-slate-300 dark:stroke-slate-700"
      />
      <rect
        x={798}
        y={130}
        width={11}
        height={11}
        rx={2}
        strokeWidth={1.3}
        className="fill-sky-500/20 stroke-sky-600"
      />
      <text
        x={816}
        y={140}
        className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300"
      >
        D = data block
      </text>
      <rect
        x={798}
        y={152}
        width={11}
        height={11}
        rx={2}
        strokeWidth={1.3}
        className="fill-amber-500/20 stroke-amber-600"
      />
      <text
        x={816}
        y={162}
        className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300"
      >
        P = parity block
      </text>

      <text
        x={480}
        y={516}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
      >
        mirroring buys safety with space · parity buys safety with write speed
      </text>

      <FigureCaption>
        RAID 5 stripes data and parity; RAID 1+0 mirrors pairs, then stripes
        across them
      </FigureCaption>
    </svg>
  );
}
