import { Arrow, Defs, Grid, FigureLabel, FigureCaption } from "./primitives";

/* -------------------------------------------------------------------------- */
/* 1. Network model: layered stack and client–server flow                     */
/* -------------------------------------------------------------------------- */

export function NetworkModel() {
  const uid = "net";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Network Model: Layered Protocol Stack and Client-Server Request Flow</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>NETWORK MODEL · LAYERS &amp; CLIENT–SERVER FLOW</FigureLabel>

      {/* ---------------- left panel: protocol stack ---------------- */}
      <rect x={36} y={64} width={452} height={356} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={36} y={64} width={452} height={30} rx={5} className="fill-slate-700/10 dark:fill-slate-700/35" />
      <text x={56} y={84} className="fill-slate-800 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-200">
        PROTOCOL STACK (TCP/IP)
      </text>

      {[
        { y: 106, name: "Application", sub: "HTTP, DNS", bar: "stroke-indigo-600" },
        { y: 160, name: "Transport", sub: "TCP / UDP", bar: "stroke-violet-600" },
        { y: 214, name: "Internet", sub: "IP", bar: "stroke-amber-600" },
        { y: 268, name: "Network access", sub: "Ethernet, Wi-Fi", bar: "stroke-emerald-600" },
      ].map((b) => (
        <g key={b.name}>
          <rect x={56} y={b.y} width={230} height={46} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <line x1={56} y1={b.y} x2={56} y2={b.y + 46} strokeWidth={4} className={b.bar} />
          <text x={171} y={b.y + 22} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">
            {b.name}
          </text>
          <text x={171} y={b.y + 38} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">
            {b.sub}
          </text>
        </g>
      ))}

      <Arrow d="M306,110 V306" uid={uid} tone="indigo" />
      <text x={316} y={152} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">encapsulation —</text>
      <text x={316} y={166} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">each layer adds its header</text>
      <Arrow d="M470,306 V110" uid={uid} tone="sky" />
      <text x={460} y={214} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">decapsulation</text>

      <text x={56} y={348} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• each layer only talks to its neighbours</text>
      <text x={56} y={370} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• headers are added going down, stripped coming up</text>
      <text x={56} y={392} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• the payload is unchanged — only the framing differs</text>

      {/* ---------------- right panel: client–server flow ---------------- */}
      <rect x={512} y={64} width={424} height={356} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={512} y={64} width={424} height={30} rx={5} className="fill-slate-700/10 dark:fill-slate-700/35" />
      <text x={532} y={84} className="fill-slate-800 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-200">
        CLIENT ↔ SERVER FLOW
      </text>

      {/* client machine */}
      <rect x={532} y={112} width={170} height={112} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={617} y={134} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">Client machine</text>
      <rect x={546} y={144} width={142} height={30} rx={3} strokeWidth={1.2} className="fill-indigo-600/10 stroke-indigo-500" />
      <text x={617} y={164} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] dark:fill-slate-100">app</text>
      <rect x={546} y={180} width={142} height={30} rx={3} strokeWidth={1.2} className="fill-slate-500/10 stroke-slate-500" />
      <text x={617} y={200} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] dark:fill-slate-100">OS</text>

      {/* server machine */}
      <rect x={764} y={112} width={168} height={112} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={848} y={134} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">Server machine</text>
      <rect x={778} y={144} width={140} height={30} rx={3} strokeWidth={1.2} className="fill-emerald-600/10 stroke-emerald-500" />
      <text x={848} y={164} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] dark:fill-slate-100">app</text>
      <rect x={778} y={180} width={140} height={30} rx={3} strokeWidth={1.2} className="fill-slate-500/10 stroke-slate-500" />
      <text x={848} y={200} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] dark:fill-slate-100">OS</text>

      {/* request / response */}
      <Arrow d="M704,150 H760" uid={uid} tone="indigo" />
      <text x={732} y={142} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">request</text>
      <Arrow d="M760,190 H706" uid={uid} tone="emerald" />
      <text x={732} y={208} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">response</text>

      {/* network cloud */}
      <rect x={630} y={276} width={180} height={64} rx={32} strokeWidth={1.5} className="fill-slate-50 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600" />
      <text x={720} y={306} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">Network</text>
      <text x={720} y={326} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">routers · links · DNS</text>
      <Arrow d="M617,226 C617,248 644,266 676,274" uid={uid} tone="sky" dashed />
      <Arrow d="M848,226 C848,248 816,266 784,274" uid={uid} tone="sky" dashed />

      {/* p2p note */}
      <rect x={532} y={352} width={400} height={56} rx={5} strokeWidth={1.2} className="fill-slate-50 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700" />
      <text x={552} y={374} className="fill-slate-700 font-mono text-[10px] font-bold tracking-[0.1em] dark:fill-slate-300">P2P NOTE</text>
      <text x={552} y={394} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-300">peer-to-peer: every node is both client and server</text>

      <FigureCaption>layers hide transport details; RPC/middleware build on this stack</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Hypervisor: Type 1 vs Type 2 virtualization                             */
/* -------------------------------------------------------------------------- */

export function Hypervisor() {
  const uid = "hyp";
  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Type 1 Bare-Metal and Type 2 Hosted Hypervisor Stacks</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>VIRTUALIZATION · TYPE 1 vs TYPE 2 HYPERVISORS</FigureLabel>

      {/* ---------------- left: Type 1 ---------------- */}
      <rect x={36} y={64} width={434} height={380} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={36} y={64} width={434} height={30} rx={5} className="fill-slate-700/10 dark:fill-slate-700/35" />
      <text x={56} y={84} className="fill-slate-800 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-200">
        TYPE 1 — BARE-METAL
      </text>

      <rect x={76} y={106} width={168} height={60} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={160} y={128} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">VM1</text>
      <text x={160} y={150} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">Guest OS + apps</text>

      <rect x={262} y={106} width={168} height={60} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={346} y={128} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">VM2</text>
      <text x={346} y={150} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">Guest OS + apps</text>

      <Arrow d="M160,168 V196" uid={uid} tone="indigo" />
      <text x={170} y={186} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">trap / emulate</text>
      <Arrow d="M346,168 V196" uid={uid} tone="indigo" />
      <text x={336} y={186} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">trap / emulate</text>

      <rect x={76} y={200} width={354} height={46} rx={4} strokeWidth={1.5} className="fill-indigo-600/10 stroke-indigo-500" />
      <text x={253} y={229} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">Hypervisor (VMM)</text>

      <Arrow d="M253,248 V268" uid={uid} tone="slate" />

      <rect x={76} y={270} width={354} height={46} rx={4} strokeWidth={1.5} className="fill-slate-700 stroke-slate-600 dark:fill-slate-800 dark:stroke-slate-600" />
      <text x={253} y={299} textAnchor="middle" className="fill-white text-[13px] font-bold">Hardware</text>

      <text x={96} y={350} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• the VMM owns the hardware directly</text>
      <text x={96} y={372} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• each VM = virtual CPU, memory, devices</text>
      <text x={96} y={394} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• strongest isolation — no host OS in between</text>
      <text x={96} y={416} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• the smallest trusted computing base</text>

      {/* ---------------- right: Type 2 ---------------- */}
      <rect x={490} y={64} width={446} height={380} rx={6} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={490} y={64} width={446} height={30} rx={5} className="fill-slate-700/10 dark:fill-slate-700/35" />
      <text x={510} y={84} className="fill-slate-800 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-200">
        TYPE 2 — HOSTED
      </text>

      <rect x={530} y={106} width={168} height={60} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={614} y={128} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">VM1</text>
      <text x={614} y={150} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">Guest OS + apps</text>

      <rect x={716} y={106} width={168} height={60} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={800} y={128} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">VM2</text>
      <text x={800} y={150} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">Guest OS + apps</text>

      <Arrow d="M614,168 V196" uid={uid} tone="violet" />
      <text x={624} y={186} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">trap / emulate</text>
      <Arrow d="M800,168 V196" uid={uid} tone="violet" />
      <text x={790} y={186} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">trap / emulate</text>

      <rect x={530} y={200} width={354} height={46} rx={4} strokeWidth={1.5} className="fill-indigo-600/10 stroke-indigo-500" />
      <text x={707} y={229} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">Hypervisor (VMM)</text>

      <Arrow d="M707,248 V260" uid={uid} tone="slate" />

      <rect x={530} y={262} width={354} height={46} rx={4} strokeWidth={1.5} className="fill-violet-600/10 stroke-violet-500" />
      <text x={707} y={291} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">Host OS (Windows, macOS, Linux)</text>

      <Arrow d="M707,310 V322" uid={uid} tone="slate" />

      <rect x={530} y={324} width={354} height={46} rx={4} strokeWidth={1.5} className="fill-slate-700 stroke-slate-600 dark:fill-slate-800 dark:stroke-slate-600" />
      <text x={707} y={353} textAnchor="middle" className="fill-white text-[13px] font-bold">Hardware</text>

      <text x={550} y={400} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• easy to install on a laptop or desktop</text>
      <text x={550} y={422} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• one extra layer = extra overhead</text>

      {/* ---------------- comparison strip ---------------- */}
      <rect x={36} y={464} width={900} height={64} rx={5} strokeWidth={1.2} className="fill-slate-50 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700" />
      <text x={56} y={490} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-300">
        Type 1: bare metal, datacenter default (ESXi, Xen, Hyper-V)
      </text>
      <text x={56} y={512} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-300">
        Type 2: runs on a desktop OS (VirtualBox, VMware Workstation)
      </text>

      <FigureCaption>guests think they own the machine; the hypervisor arbitrates</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Access matrix with ACL and capability views                             */
/* -------------------------------------------------------------------------- */

export function AccessMatrix() {
  const uid = "amx";

  const cols = ["CPU", "Memory", "File 1", "File 2", "Printer"];
  const rows: Array<{ dom: string; cells: string[] }> = [
    { dom: "D1", cells: ["execute", "read/write", "read", "own", "—"] },
    { dom: "D2", cells: ["—", "read/write", "—", "—", "print"] },
    { dom: "D3", cells: ["—", "—", "—", "read", "—"] },
  ];

  const x0 = 40;
  const domW = 70;
  const colW = 96;
  const headY = 100;
  const headH = 34;
  const rowH = 46;
  const colX = (i: number) => x0 + domW + i * colW;
  const rowY = (i: number) => headY + headH + i * rowH;

  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Access Matrix of Domains and Objects with ACL and Capability Views</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>PROTECTION · ACCESS MATRIX, ACL &amp; CAPABILITIES</FigureLabel>

      <text x={40} y={88} className="fill-slate-700 font-mono text-[10.5px] font-bold tracking-[0.1em] dark:fill-slate-300">
        ACCESS MATRIX
      </text>

      {/* table body */}
      <rect x={x0} y={headY} width={domW + colW * cols.length} height={headH + rowH * rows.length} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={x0} y={headY} width={domW + colW * cols.length} height={headH} className="fill-slate-100 dark:fill-slate-800" />
      <rect x={x0} y={headY} width={domW} height={headH + rowH * rows.length} className="fill-slate-100 dark:fill-slate-800" />

      {/* highlighted column (File 1) and row (D2) */}
      <rect x={colX(2)} y={headY} width={colW} height={headH + rowH * rows.length} fill="none" stroke="var(--chart-2)" strokeWidth={2} strokeDasharray="6 4" />
      <rect x={x0} y={rowY(1)} width={domW + colW * cols.length} height={rowH} fill="var(--chart-3)" fillOpacity={0.12} stroke="var(--chart-3)" strokeWidth={2} strokeDasharray="6 4" />

      {/* grid lines */}
      {cols.map((c, i) => (
        <line key={c} x1={colX(i)} y1={headY} x2={colX(i)} y2={headY + headH + rowH * rows.length} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
      ))}
      {rows.map((r) => (
        <line key={r.dom} x1={x0} y1={rowY(rows.indexOf(r)) + rowH} x2={x0 + domW + colW * cols.length} y2={rowY(rows.indexOf(r)) + rowH} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
      ))}
      <line x1={x0} y1={headY + headH} x2={x0 + domW + colW * cols.length} y2={headY + headH} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />

      {/* header text */}
      <text x={x0 + domW / 2} y={headY + 22} textAnchor="middle" className="fill-slate-800 font-mono text-[10px] font-bold dark:fill-slate-200">Domain</text>
      {cols.map((c, i) => (
        <text key={c} x={colX(i) + colW / 2} y={headY + 22} textAnchor="middle" className="fill-slate-800 font-mono text-[10px] font-bold dark:fill-slate-200">{c}</text>
      ))}

      {/* cells */}
      {rows.map((r, ri) => (
        <g key={r.dom}>
          <text x={x0 + domW / 2} y={rowY(ri) + rowH / 2 + 4} textAnchor="middle" className="fill-slate-900 font-mono text-[11px] font-bold dark:fill-slate-100">{r.dom}</text>
          {r.cells.map((cell, ci) => (
            <text
              key={`${r.dom}-${cols[ci]}`}
              x={colX(ci) + colW / 2}
              y={rowY(ri) + rowH / 2 + 4}
              textAnchor="middle"
              className={cell === "—" ? "fill-slate-400 font-mono text-[10px] dark:fill-slate-500" : "fill-slate-900 font-mono text-[10px] dark:fill-slate-100"}
            >
              {cell}
            </text>
          ))}
        </g>
      ))}

      <text x={40} y={310} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• cells hold the rights a domain has over an object</text>
      <text x={40} y={332} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• no single owner — protection is a relation, not a flag</text>
      <text x={40} y={354} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">• an empty cell (—) means no access at all</text>

      {/* ACL view — column of the matrix */}
      <Arrow d="M350,96 V74 H610 V160 H634" uid={uid} tone="amber" />
      <rect x={640} y={100} width={290} height={120} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={640} y={100} width={290} height={28} rx={5} className="fill-amber-500/15 dark:fill-amber-500/20" />
      <text x={656} y={120} className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">ACL (access control list)</text>
      <text x={656} y={152} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">column of the matrix =</text>
      <text x={656} y={172} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">per-file access list</text>
      <text x={656} y={198} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">File 1 → [ D1: read, D2: —, D3: — ]</text>

      {/* Capability view — row of the matrix */}
      <Arrow d="M594,203 H616 V300 H634" uid={uid} tone="sky" />
      <rect x={640} y={260} width={290} height={120} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={640} y={260} width={290} height={28} rx={5} className="fill-sky-500/15 dark:fill-sky-500/20" />
      <text x={656} y={280} className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">Capability (ticket)</text>
      <text x={656} y={312} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">row of the matrix =</text>
      <text x={656} y={332} className="fill-slate-600 font-mono text-[9.8px] dark:fill-slate-300">unforgeable ticket</text>
      <text x={656} y={358} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">D2 → {`{ memory: rw, printer: print }`}</text>

      {/* takeaway strip */}
      <rect x={40} y={414} width={890} height={56} rx={5} strokeWidth={1.2} className="fill-slate-50 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700" />
      <text x={60} y={448} className="fill-slate-600 font-mono text-[10px] dark:fill-slate-300">
        ACLs answer “who may touch this file”; capabilities answer “what may this program do” — same matrix, two views.
      </text>

      <FigureCaption>domains × objects — the matrix defines who may do what</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Linux system structure                                                  */
/* -------------------------------------------------------------------------- */

export function LinuxKernel() {
  const uid = "lin";

  const subs = [
    { x: 115, l1: "VFS", l2: "virtual files" },
    { x: 239, l1: "Process", l2: "management" },
    { x: 363, l1: "Memory", l2: "management" },
    { x: 487, l1: "Networking", l2: "sockets" },
    { x: 611, l1: "Device", l2: "drivers" },
  ];

  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Linux System Structure: User Processes, System Calls, Monolithic Kernel and Hardware</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>LINUX SYSTEM STRUCTURE · MONOLITHIC KERNEL WITH MODULES</FigureLabel>

      {/* user processes */}
      <rect x={100} y={60} width={640} height={76} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <text x={420} y={90} textAnchor="middle" className="fill-slate-900 text-[14px] font-bold dark:fill-slate-100">User processes</text>
      <text x={420} y={114} textAnchor="middle" className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400">shell · editors · browsers</text>

      {/* system call boundary arrows */}
      <Arrow d="M340,140 V174" uid={uid} tone="indigo" />
      <text x={328} y={160} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">system calls</text>
      <Arrow d="M540,174 V140" uid={uid} tone="emerald" />
      <text x={552} y={160} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">return</text>

      {/* system call interface band */}
      <rect x={100} y={176} width={640} height={46} rx={4} strokeWidth={1.5} className="fill-indigo-600/10 stroke-indigo-500" />
      <text x={420} y={205} textAnchor="middle" className="fill-slate-900 text-[13px] font-bold dark:fill-slate-100">System call interface / libc</text>
      <text x={726} y={205} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">trap into kernel</text>

      {/* kernel box */}
      <rect x={100} y={256} width={640} height={196} rx={6} strokeWidth={2} className="fill-white stroke-slate-500 dark:fill-slate-900 dark:stroke-slate-500" />
      <text x={116} y={284} className="fill-slate-800 font-mono text-[11px] font-bold tracking-[0.14em] dark:fill-slate-200">KERNEL (ONE ADDRESS SPACE)</text>

      {subs.map((s) => (
        <g key={s.l1}>
          <rect x={s.x} y={300} width={114} height={64} rx={4} strokeWidth={1.5} className="fill-slate-50 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600" />
          <text x={s.x + 57} y={330} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-bold dark:fill-slate-100">{s.l1}</text>
          <text x={s.x + 57} y={348} textAnchor="middle" className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400">{s.l2}</text>
        </g>
      ))}

      <Arrow d="M600,412 V370" uid={uid} tone="emerald" dashed />
      <text x={728} y={424} textAnchor="end" className="fill-slate-500 font-mono text-[9.8px] dark:fill-slate-400">loadable modules: insmod / rmmod</text>
      <text x={116} y={424} className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300">modules link in and out while the system runs</text>

      {/* side note: procfs / sysfs */}
      <rect x={764} y={256} width={172} height={196} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={764} y={256} width={172} height={28} rx={5} className="fill-emerald-600/15 dark:fill-emerald-600/20" />
      <text x={776} y={276} className="fill-slate-900 text-[11px] font-bold dark:fill-slate-100">PROCFS / SYSFS</text>
      <text x={776} y={312} className="fill-slate-600 font-mono text-[9.3px] dark:fill-slate-300">`/proc` and `/sys` expose</text>
      <text x={776} y={330} className="fill-slate-600 font-mono text-[9.3px] dark:fill-slate-300">kernel state to user space</text>
      <text x={776} y={358} className="fill-slate-500 font-mono text-[9.3px] dark:fill-slate-400">/proc/self/status</text>
      <text x={776} y={378} className="fill-slate-500 font-mono text-[9.3px] dark:fill-slate-400">/proc/meminfo</text>
      <text x={776} y={398} className="fill-slate-500 font-mono text-[9.3px] dark:fill-slate-400">/sys/class/leds/…</text>
      <text x={776} y={428} className="fill-slate-600 font-mono text-[9.3px] dark:fill-slate-300">reads = live kernel data</text>

      {/* interrupts up from hardware */}
      <Arrow d="M200,474 V456" uid={uid} tone="rose" dashed />
      <text x={212} y={468} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">interrupts &amp; traps</text>

      {/* hardware band */}
      <rect x={100} y={476} width={640} height={56} rx={5} strokeWidth={1.5} className="fill-slate-700 stroke-slate-600 dark:fill-slate-800 dark:stroke-slate-600" />
      <text x={420} y={500} textAnchor="middle" className="fill-white text-[14px] font-bold">Hardware</text>
      <text x={420} y={520} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">CPU · memory · I/O</text>

      <FigureCaption>monolithic kernel with loadable modules — one address space, fast calls</FigureCaption>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Windows NT architecture                                                 */
/* -------------------------------------------------------------------------- */

export function WindowsNT() {
  const uid = "win";

  const apps = [
    { x: 40, w: 300, label: "Win32 apps" },
    { x: 352, w: 268, label: "WSL" },
  ];
  const subs = [
    { x: 40, w: 300, label: "Win32 subsystem" },
    { x: 352, w: 268, label: "WSL / POSIX" },
  ];
  const exec = [
    { x: 52, l1: "Object", l2: "manager" },
    { x: 194, l1: "I/O", l2: "manager" },
    { x: 336, l1: "Process &", l2: "VM manager" },
    { x: 478, l1: "Security", l2: "reference monitor" },
  ];

  return (
    <svg viewBox="0 0 960 580" role="img" aria-labelledby={`${uid}-title`} className="h-auto w-full font-sans">
      <title id={`${uid}-title`}>Windows NT Architecture across the User and Kernel Mode Boundary</title>
      <Defs uid={uid} />
      <Grid uid={uid} />
      <FigureLabel>WINDOWS NT ARCHITECTURE · USER / KERNEL MODE SPLIT</FigureLabel>

      {/* ---------- user mode ---------- */}
      <text x={40} y={70} className="fill-slate-700 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-300">
        USER MODE · RING 3
      </text>

      {apps.map((a) => (
        <g key={a.label}>
          <rect x={a.x} y={84} width={a.w} height={52} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <text x={a.x + a.w / 2} y={116} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">{a.label}</text>
        </g>
      ))}
      <text x={575} y={160} textAnchor="middle" className="fill-slate-400 font-mono text-[9px] dark:fill-slate-500">application layer</text>

      <Arrow d="M190,138 V172" uid={uid} tone="indigo" />
      <text x={202} y={160} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">Win32 API</text>
      <Arrow d="M486,138 V172" uid={uid} tone="indigo" />

      {subs.map((s) => (
        <g key={s.label}>
          <rect x={s.x} y={176} width={s.w} height={48} rx={4} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
          <text x={s.x + s.w / 2} y={206} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">{s.label}</text>
        </g>
      ))}

      {/* registry side box */}
      <rect x={648} y={84} width={288} height={116} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={648} y={84} width={288} height={28} rx={5} className="fill-violet-500/15 dark:fill-violet-500/20" />
      <text x={664} y={104} className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">Registry</text>
      <text x={664} y={136} className="fill-slate-600 font-mono text-[9.6px] dark:fill-slate-300">hierarchical config store</text>
      <text x={664} y={156} className="fill-slate-500 font-mono text-[9.6px] dark:fill-slate-400">HKLM\…, HKCU\…</text>
      <text x={664} y={176} className="fill-slate-500 font-mono text-[9.6px] dark:fill-slate-400">drivers, services, policy</text>

      {/* ---------- mode boundary ---------- */}
      <line x1={24} y1={252} x2={936} y2={252} stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="8 6" className="text-slate-500" />
      <text x={930} y={246} textAnchor="end" className="fill-slate-600 font-mono text-[10px] font-bold dark:fill-slate-300">
        user / kernel boundary (ring 3 / ring 0)
      </text>
      <text x={40} y={268} className="fill-slate-700 font-mono text-[10px] font-bold tracking-[0.14em] dark:fill-slate-300">
        KERNEL MODE · RING 0
      </text>

      {/* system call arrows across the boundary */}
      <Arrow d="M330,226 V276" uid={uid} tone="violet" />
      <text x={318} y={244} textAnchor="end" className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">system calls</text>
      <Arrow d="M486,226 V276" uid={uid} tone="violet" />

      {/* ---------- executive ---------- */}
      <rect x={40} y={278} width={580} height={104} rx={5} strokeWidth={2} className="fill-white stroke-slate-500 dark:fill-slate-900 dark:stroke-slate-500" />
      <text x={56} y={300} className="fill-slate-800 font-mono text-[11px] font-bold tracking-[0.14em] dark:fill-slate-200">EXECUTIVE</text>
      {exec.map((e) => (
        <g key={e.l1}>
          <rect x={e.x} y={310} width={130} height={60} rx={4} strokeWidth={1.5} className="fill-slate-50 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600" />
          <text x={e.x + 65} y={334} textAnchor="middle" className="fill-slate-900 text-[11px] font-bold dark:fill-slate-100">{e.l1}</text>
          <text x={e.x + 65} y={352} textAnchor="middle" className="fill-slate-900 text-[11px] font-bold dark:fill-slate-100">{e.l2}</text>
        </g>
      ))}

      {/* ntfs side note */}
      <Arrow d="M622,340 H644" uid={uid} tone="slate" dashed />
      <rect x={648} y={300} width={288} height={120} rx={5} strokeWidth={1.5} className="fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-600" />
      <rect x={648} y={300} width={288} height={28} rx={5} className="fill-emerald-500/15 dark:fill-emerald-500/20" />
      <text x={664} y={320} className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100">NTFS</text>
      <text x={664} y={352} className="fill-slate-600 font-mono text-[9.6px] dark:fill-slate-300">MFT — every file is a record</text>
      <text x={664} y={374} className="fill-slate-600 font-mono text-[9.6px] dark:fill-slate-300">ACLs per file and directory</text>
      <text x={664} y={396} className="fill-slate-600 font-mono text-[9.6px] dark:fill-slate-300">journaling — crash-safe writes</text>

      {/* ---------- kernel, HAL, hardware ---------- */}
      <rect x={40} y={392} width={580} height={40} rx={4} strokeWidth={1.5} className="fill-indigo-600/10 stroke-indigo-500" />
      <text x={330} y={417} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">Kernel — scheduling, synchronization, traps</text>

      <rect x={40} y={442} width={580} height={36} rx={4} strokeWidth={1.5} className="fill-sky-600/10 stroke-sky-500" />
      <text x={330} y={465} textAnchor="middle" className="fill-slate-900 text-[12.5px] font-bold dark:fill-slate-100">HAL — hardware abstraction layer</text>

      <Arrow d="M200,480 V494" uid={uid} tone="sky" />
      <text x={212} y={490} className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400">device drivers</text>

      <rect x={40} y={496} width={580} height={44} rx={5} strokeWidth={1.5} className="fill-slate-700 stroke-slate-600 dark:fill-slate-800 dark:stroke-slate-600" />
      <text x={330} y={523} textAnchor="middle" className="fill-white text-[14px] font-bold">Hardware</text>

      <FigureCaption>hybrid kernel: a strict mode split with a small, privileged core</FigureCaption>
    </svg>
  );
}
