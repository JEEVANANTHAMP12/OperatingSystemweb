import { useMemo, useState } from "react";
import { Cpu, HardDrive, Layers, RotateCcw, ShieldCheck, Zap } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* 1. CPU Scheduling Simulator (FCFS / SJF / Round Robin)                     */
/* -------------------------------------------------------------------------- */

type ProcInput = { id: string; arrival: number; burst: number; color: string };
type GanttSlot = { id: string; start: number; end: number; color: string };

const DEFAULT_PROCS: ProcInput[] = [
  { id: "P1", arrival: 0, burst: 5, color: "#58cc02" },
  { id: "P2", arrival: 1, burst: 3, color: "#38bdf8" },
  { id: "P3", arrival: 2, burst: 6, color: "#f59e0b" },
  { id: "P4", arrival: 3, burst: 2, color: "#a78bfa" },
];

function runCpuSchedule(
  procs: ProcInput[],
  algo: "FCFS" | "SJF" | "RR",
  quantum: number,
) {
  const slots: GanttSlot[] = [];
  const remaining = new Map(procs.map((p) => [p.id, p.burst]));
  const firstStart = new Map<string, number>();
  const completion = new Map<string, number>();
  const sorted = [...procs].sort((a, b) => a.arrival - b.arrival);

  if (algo === "FCFS") {
    let t = 0;
    for (const p of sorted) {
      if (t < p.arrival) t = p.arrival;
      firstStart.set(p.id, t);
      slots.push({ id: p.id, start: t, end: t + p.burst, color: p.color });
      t += p.burst;
      completion.set(p.id, t);
    }
  } else if (algo === "SJF") {
    const done = new Set<string>();
    let t = 0;
    while (done.size < sorted.length) {
      const ready = sorted.filter((p) => !done.has(p.id) && p.arrival <= t);
      if (ready.length === 0) {
        t = sorted.find((p) => !done.has(p.id))!.arrival;
        continue;
      }
      ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
      const next = ready[0];
      firstStart.set(next.id, t);
      slots.push({ id: next.id, start: t, end: t + next.burst, color: next.color });
      t += next.burst;
      completion.set(next.id, t);
      done.add(next.id);
    }
  } else {
    const q = Math.max(1, quantum);
    let t = 0;
    let idx = 0;
    const queue: ProcInput[] = [];
    while (idx < sorted.length && sorted[idx].arrival <= t) {
      queue.push(sorted[idx++]);
    }
    while (queue.length > 0 || idx < sorted.length) {
      if (queue.length === 0) {
        t = sorted[idx].arrival;
        while (idx < sorted.length && sorted[idx].arrival <= t) {
          queue.push(sorted[idx++]);
        }
      }
      const p = queue.shift()!;
      if (!firstStart.has(p.id)) firstStart.set(p.id, t);
      const rem = remaining.get(p.id) ?? 0;
      const slice = Math.min(rem, q);
      slots.push({ id: p.id, start: t, end: t + slice, color: p.color });
      t += slice;
      remaining.set(p.id, rem - slice);
      while (idx < sorted.length && sorted[idx].arrival <= t) {
        queue.push(sorted[idx++]);
      }
      if (rem - slice > 0) queue.push(p);
      else completion.set(p.id, t);
    }
  }

  const totalTime = slots.length > 0 ? slots[slots.length - 1].end : 1;
  const rows = procs.map((p) => {
    const ct = completion.get(p.id) ?? 0;
    const tat = ct - p.arrival;
    const wt = tat - p.burst;
    const rt = (firstStart.get(p.id) ?? p.arrival) - p.arrival;
    return { ...p, ct, tat, wt, rt };
  });

  const avgTat = rows.reduce((s, r) => s + r.tat, 0) / rows.length;
  const avgWt = rows.reduce((s, r) => s + r.wt, 0) / rows.length;
  const avgRt = rows.reduce((s, r) => s + r.rt, 0) / rows.length;

  return { slots, totalTime, rows, avgTat, avgWt, avgRt };
}

export function CpuSchedulerSim() {
  const [algo, setAlgo] = useState<"FCFS" | "SJF" | "RR">("RR");
  const [quantum, setQuantum] = useState(2);

  const result = useMemo(
    () => runCpuSchedule(DEFAULT_PROCS, algo, quantum),
    [algo, quantum],
  );

  return (
    <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#3c8c02] dark:text-[#74eb1f]">
            <Cpu className="size-3.5" />
            Interactive Simulator
          </p>
          <h3 className="mt-0.5 text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
            CPU Scheduling Gantt Chart
          </h3>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-[#f1f5f9] p-1 dark:bg-muted">
          {(["FCFS", "SJF", "RR"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setAlgo(mode)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12px] font-extrabold transition-colors",
                algo === mode
                  ? "bg-[#58cc02] text-[#123000]"
                  : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
              )}
            >
              {mode === "RR" ? "Round Robin" : mode}
            </button>
          ))}
        </div>
      </div>

      {algo === "RR" ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#f6f7f9] px-4 py-2.5 dark:bg-secondary/50">
          <label
            htmlFor="rr-quantum"
            className="text-[13px] font-extrabold text-[#1f2430] dark:text-foreground"
          >
            Time quantum `q`:{" "}
            <span className="font-mono text-[#3c8c02] dark:text-[#74eb1f]">
              {quantum} ms
            </span>
          </label>
          <input
            id="rr-quantum"
            type="range"
            min={1}
            max={6}
            value={quantum}
            onChange={(e) => setQuantum(Number(e.target.value))}
            className="h-2 flex-1 max-w-[220px] accent-[#58cc02]"
          />
        </div>
      ) : null}

      {/* Gantt Chart */}
      <div className="mt-5 overflow-x-auto">
        <div className="min-w-[480px]">
          <div className="flex h-12 w-full overflow-hidden rounded-xl border border-[#e5e7eb] dark:border-border">
            {result.slots.map((slot, i) => {
              const widthPct = ((slot.end - slot.start) / result.totalTime) * 100;
              return (
                <div
                  key={`${slot.id}-${slot.start}-${i}`}
                  style={{ width: `${widthPct}%`, backgroundColor: slot.color }}
                  title={`${slot.id}: ${slot.start} → ${slot.end} ms`}
                  className="flex flex-col items-center justify-center border-r border-black/15 text-[#0f172a] last:border-r-0"
                >
                  <span className="font-mono text-[12px] font-extrabold leading-none">
                    {slot.id}
                  </span>
                  <span className="mt-0.5 font-mono text-[9.5px] font-bold opacity-80">
                    {slot.end - slot.start}ms
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex w-full justify-between font-mono text-[11px] font-semibold text-muted-foreground">
            <span>0 ms</span>
            <span>{Math.round(result.totalTime / 2)} ms</span>
            <span>{result.totalTime} ms</span>
          </div>
        </div>
      </div>

      {/* Metrics summary */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[
          { label: "Avg Turnaround", value: `${result.avgTat.toFixed(2)} ms` },
          { label: "Avg Waiting", value: `${result.avgWt.toFixed(2)} ms` },
          { label: "Avg Response", value: `${result.avgRt.toFixed(2)} ms` },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40"
          >
            <p className="text-[11px] font-bold text-muted-foreground">{m.label}</p>
            <p className="mt-0.5 font-mono text-[15px] font-extrabold text-[#1f2430] tabular-nums dark:text-foreground">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Per-process table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[#e5e7eb] font-mono text-[11px] text-muted-foreground dark:border-border">
              <th className="py-2 pr-3">Process</th>
              <th className="py-2 pr-3">Arrival</th>
              <th className="py-2 pr-3">Burst</th>
              <th className="py-2 pr-3">CT</th>
              <th className="py-2 pr-3">TAT</th>
              <th className="py-2 pr-3">WT</th>
              <th className="py-2">RT</th>
            </tr>
          </thead>
          <tbody className="font-mono font-semibold tabular-nums">
            {result.rows.map((r) => (
              <tr
                key={r.id}
                className="border-b border-[#e5e7eb]/60 last:border-b-0 dark:border-border/60"
              >
                <td className="py-2 pr-3">
                  <span className="inline-flex items-center gap-1.5 font-extrabold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    {r.id}
                  </span>
                </td>
                <td className="py-2 pr-3">{r.arrival}</td>
                <td className="py-2 pr-3">{r.burst}</td>
                <td className="py-2 pr-3">{r.ct}</td>
                <td className="py-2 pr-3">{r.tat}</td>
                <td className="py-2 pr-3">{r.wt}</td>
                <td className="py-2">{r.rt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Page Replacement Visualizer (FIFO / LRU / Optimal)                      */
/* -------------------------------------------------------------------------- */

function simulatePaging(
  refs: number[],
  capacity: number,
  algo: "FIFO" | "LRU" | "CLOCK" | "OPT",
) {
  const frames: number[] = [];
  const refBits: number[] = [];
  const lastUsed = new Map<number, number>();
  let fifoIdx = 0;
  let clockHand = 0;
  let faults = 0;
  let hits = 0;

  const steps = refs.map((page, i) => {
    const existingIdx = frames.indexOf(page);
    const isHit = existingIdx !== -1;
    if (isHit) {
      hits++;
      refBits[existingIdx] = 1;
    } else {
      faults++;
      if (frames.length < capacity) {
        frames.push(page);
        refBits.push(1);
      } else if (algo === "FIFO") {
        frames[fifoIdx] = page;
        fifoIdx = (fifoIdx + 1) % capacity;
      } else if (algo === "CLOCK") {
        while (refBits[clockHand] === 1) {
          refBits[clockHand] = 0;
          clockHand = (clockHand + 1) % capacity;
        }
        frames[clockHand] = page;
        refBits[clockHand] = 1;
        clockHand = (clockHand + 1) % capacity;
      } else if (algo === "LRU") {
        let victimIdx = 0;
        let oldest = Infinity;
        for (let f = 0; f < frames.length; f++) {
          const usedAt = lastUsed.get(frames[f]) ?? -1;
          if (usedAt < oldest) {
            oldest = usedAt;
            victimIdx = f;
          }
        }
        frames[victimIdx] = page;
      } else {
        let victimIdx = 0;
        let farthest = -1;
        for (let f = 0; f < frames.length; f++) {
          const nextUse = refs.slice(i + 1).indexOf(frames[f]);
          if (nextUse === -1) {
            victimIdx = f;
            break;
          }
          if (nextUse > farthest) {
            farthest = nextUse;
            victimIdx = f;
          }
        }
        frames[victimIdx] = page;
      }
    }
    lastUsed.set(page, i);
    return {
      page,
      isHit,
      snapshot: Array.from({ length: capacity }, (_, k) =>
        k < frames.length ? frames[k] : null,
      ),
    };
  });

  return { steps, faults, hits };
}

export function PageReplacementSim() {
  const [algo, setAlgo] = useState<"FIFO" | "LRU" | "CLOCK" | "OPT">("LRU");
  const [frameCount, setFrameCount] = useState(3);
  const [rawRefs, setRawRefs] = useState("1, 2, 3, 4, 1, 2, 5, 1, 2, 3");

  const refs = useMemo(
    () =>
      rawRefs
        .split(/[\s,]+/)
        .map((s) => Number.parseInt(s, 10))
        .filter((n) => Number.isFinite(n) && n >= 0)
        .slice(0, 16),
    [rawRefs],
  );

  const sim = useMemo(
    () => simulatePaging(refs.length ? refs : [1, 2, 3], frameCount, algo),
    [refs, frameCount, algo],
  );

  const total = sim.steps.length;
  const hitRate = total > 0 ? Math.round((sim.hits / total) * 100) : 0;

  return (
    <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#3c8c02] dark:text-[#74eb1f]">
            <Layers className="size-3.5" />
            Interactive Simulator
          </p>
          <h3 className="mt-0.5 text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
            Page Replacement Visualizer
          </h3>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-[#f1f5f9] p-1 dark:bg-muted">
          {(["FIFO", "LRU", "CLOCK", "OPT"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setAlgo(mode)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12px] font-extrabold transition-colors",
                algo === mode
                  ? "bg-[#58cc02] text-[#123000]"
                  : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
              )}
            >
              {mode === "OPT" ? "Optimal" : mode === "CLOCK" ? "Clock" : mode}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={rawRefs}
          onChange={(e) => setRawRefs(e.target.value)}
          aria-label="Page reference string"
          className="h-10 min-w-[200px] flex-1 rounded-xl border border-[#e5e7eb] bg-[#f6f7f9] px-3 font-mono text-[13px] font-semibold outline-none focus:border-[#58cc02] dark:border-border dark:bg-secondary/50 dark:text-foreground"
        />
        <label className="flex items-center gap-2 text-[13px] font-bold">
          <span>Frames:</span>
          <select
            value={frameCount}
            onChange={(e) => setFrameCount(Number(e.target.value))}
            className="h-10 rounded-xl border border-[#e5e7eb] bg-[#f6f7f9] px-2.5 font-mono text-[13px] font-extrabold dark:border-border dark:bg-secondary/50 dark:text-foreground"
          >
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setRawRefs("1, 2, 3, 4, 1, 2, 5, 1, 2, 3")}
          aria-label="Reset reference string"
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border border-[#e5e7eb] bg-white text-muted-foreground hover:text-foreground dark:border-border dark:bg-secondary"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-max gap-1.5 pb-1">
          {sim.steps.map((st, idx) => (
            <div
              key={`${st.page}-${idx}`}
              className="flex w-11 flex-col items-center gap-1"
            >
              <span className="font-mono text-[12px] font-extrabold text-[#1f2430] dark:text-foreground">
                {st.page}
              </span>
              <div
                className={cn(
                  "flex w-full flex-col overflow-hidden rounded-lg border",
                  st.isHit
                    ? "border-emerald-400/60 bg-emerald-50/70 dark:bg-emerald-500/10"
                    : "border-rose-400/60 bg-rose-50/70 dark:bg-rose-500/10",
                )}
              >
                {st.snapshot.map((val, r) => (
                  <span
                    key={r}
                    className="flex h-7 items-center justify-center border-b border-black/10 font-mono text-[11.5px] font-bold last:border-b-0 dark:border-white/10"
                  >
                    {val === null ? "–" : val}
                  </span>
                ))}
              </div>
              <span
                className={cn(
                  "font-mono text-[9.5px] font-extrabold uppercase",
                  st.isHit
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400",
                )}
              >
                {st.isHit ? "HIT" : "FLT"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">Page Faults</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold text-rose-600 dark:text-rose-400">
            {sim.faults}
          </p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">Page Hits</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold text-emerald-600 dark:text-emerald-400">
            {sim.hits}
          </p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">Hit Rate</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold text-[#1f2430] dark:text-foreground">
            {hitRate}%
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Disk Scheduling Visualizer (FCFS / SSTF / SCAN / LOOK)                  */
/* -------------------------------------------------------------------------- */

function simulateDisk(
  requests: number[],
  start: number,
  algo: "FCFS" | "SSTF" | "SCAN" | "C-SCAN" | "LOOK",
) {
  const order: number[] = [start];
  if (algo === "FCFS") {
    order.push(...requests);
  } else if (algo === "SSTF") {
    const left = [...requests];
    let head = start;
    while (left.length > 0) {
      let best = 0;
      for (let i = 1; i < left.length; i++) {
        if (Math.abs(left[i] - head) < Math.abs(left[best] - head)) best = i;
      }
      head = left.splice(best, 1)[0];
      order.push(head);
    }
  } else if (algo === "C-SCAN") {
    const up = requests.filter((r) => r >= start).sort((a, b) => a - b);
    const down = requests.filter((r) => r < start).sort((a, b) => a - b);
    order.push(...up);
    if (down.length > 0) {
      order.push(199, 0);
      order.push(...down);
    }
  } else {
    const up = requests.filter((r) => r >= start).sort((a, b) => a - b);
    const down = requests.filter((r) => r < start).sort((a, b) => b - a);
    order.push(...up);
    if (algo === "SCAN" && down.length > 0) order.push(199);
    order.push(...down);
  }

  let movement = 0;
  for (let i = 1; i < order.length; i++) {
    movement += Math.abs(order[i] - order[i - 1]);
  }
  return { order, movement };
}

const DISK_REQUESTS = [98, 183, 37, 122, 14, 124, 65, 67];

export function DiskSchedulerSim() {
  const [algo, setAlgo] = useState<"FCFS" | "SSTF" | "SCAN" | "C-SCAN" | "LOOK">("SSTF");
  const [head, setHead] = useState(53);

  const sim = useMemo(
    () => simulateDisk(DISK_REQUESTS, head, algo),
    [head, algo],
  );

  const w = 520;
  const h = 150;
  const pts = sim.order.map((track, idx) => ({
    x: 20 + (track / 199) * (w - 40),
    y: 22 + (idx / Math.max(1, sim.order.length - 1)) * (h - 38),
    track,
  }));

  return (
    <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#3c8c02] dark:text-[#74eb1f]">
            <HardDrive className="size-3.5" />
            Interactive Simulator
          </p>
          <h3 className="mt-0.5 text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
            Disk Arm Seek Visualizer
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#f1f5f9] p-1 dark:bg-muted">
          {(["FCFS", "SSTF", "SCAN", "C-SCAN", "LOOK"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setAlgo(mode)}
              className={cn(
                "cursor-pointer rounded-lg px-2.5 py-1.5 text-[12px] font-extrabold transition-colors",
                algo === mode
                  ? "bg-[#58cc02] text-[#123000]"
                  : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f6f7f9] px-4 py-2.5 dark:bg-secondary/50">
        <label
          htmlFor="disk-head"
          className="flex items-center gap-2 text-[13px] font-extrabold"
        >
          Head start: <span className="font-mono text-[#3c8c02] dark:text-[#74eb1f]">{head}</span>
        </label>
        <input
          id="disk-head"
          type="range"
          min={0}
          max={199}
          value={head}
          onChange={(e) => setHead(Number(e.target.value))}
          className="h-2 flex-1 max-w-[240px] accent-[#58cc02]"
        />
        <span className="rounded-full bg-[#eefbe3] px-3 py-1 font-mono text-[12px] font-extrabold text-[#2b6b00] dark:bg-[#58cc02]/15 dark:text-[#74eb1f]">
          Total seek: {sim.movement} tracks
        </span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 dark:border-border dark:bg-secondary/30">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full min-w-[420px]">
          <line x1={20} y1={14} x2={w - 20} y2={14} strokeWidth={1.5} className="stroke-slate-300 dark:stroke-slate-700" />
          {[0, 50, 100, 150, 199].map((t) => (
            <text
              key={t}
              x={20 + (t / 199) * (w - 40)}
              y={10}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[9px] dark:fill-slate-400"
            >
              {t}
            </text>
          ))}
          <polyline
            fill="none"
            stroke="#58cc02"
            strokeWidth={2.5}
            strokeLinejoin="round"
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
          />
          {pts.map((p, i) => (
            <g key={`${p.track}-${i}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={i === 0 ? 5 : 3.5}
                fill={i === 0 ? "#f59e0b" : "#58cc02"}
              />
              <text
                x={p.x}
                y={p.y + 13}
                textAnchor="middle"
                className="fill-slate-700 font-mono text-[8.5px] font-bold dark:fill-slate-300"
              >
                {p.track}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Banker's Algorithm Deadlock Safety Simulator (Module 5)                 */
/* -------------------------------------------------------------------------- */

const BANKER_PROCS = [
  { id: "P0", alloc: [0, 1, 0], max: [7, 5, 3] },
  { id: "P1", alloc: [2, 0, 0], max: [3, 2, 2] },
  { id: "P2", alloc: [3, 0, 2], max: [9, 0, 2] },
  { id: "P3", alloc: [2, 1, 1], max: [2, 2, 2] },
  { id: "P4", alloc: [0, 0, 2], max: [4, 3, 3] },
];

function evaluateBanker(
  avail: [number, number, number],
  reqProc: string,
  req: [number, number, number],
) {
  const procs = BANKER_PROCS.map((p) => {
    const alloc = [...p.alloc] as [number, number, number];
    const need = [
      p.max[0] - p.alloc[0],
      p.max[1] - p.alloc[1],
      p.max[2] - p.alloc[2],
    ] as [number, number, number];
    return { id: p.id, alloc, max: p.max, need };
  });

  const target = procs.find((p) => p.id === reqProc);
  const work = [...avail] as [number, number, number];

  if (target && req.some((v) => v > 0)) {
    for (let r = 0; r < 3; r++) {
      if (req[r] > target.need[r]) {
        return {
          status: "error" as const,
          reason: `${reqProc} requested more than its declared remaining Need.`,
          sequence: [] as string[],
          trace: [] as { proc: string; workAfter: [number, number, number] }[],
          procs,
        };
      }
      if (req[r] > work[r]) {
        return {
          status: "wait" as const,
          reason: `Insufficient Available resources — ${reqProc} must wait.`,
          sequence: [] as string[],
          trace: [] as { proc: string; workAfter: [number, number, number] }[],
          procs,
        };
      }
    }
    for (let r = 0; r < 3; r++) {
      work[r] -= req[r];
      target.alloc[r] += req[r];
      target.need[r] -= req[r];
    }
  }

  const finished = new Set<string>();
  const sequence: string[] = [];
  const trace: { proc: string; workAfter: [number, number, number] }[] = [];

  let progressed = true;
  while (progressed && finished.size < procs.length) {
    progressed = false;
    for (const p of procs) {
      if (finished.has(p.id)) continue;
      if (p.need[0] <= work[0] && p.need[1] <= work[1] && p.need[2] <= work[2]) {
        work[0] += p.alloc[0];
        work[1] += p.alloc[1];
        work[2] += p.alloc[2];
        finished.add(p.id);
        sequence.push(p.id);
        trace.push({ proc: p.id, workAfter: [work[0], work[1], work[2]] });
        progressed = true;
      }
    }
  }

  return {
    status: finished.size === procs.length ? ("safe" as const) : ("unsafe" as const),
    reason:
      finished.size === procs.length
        ? "A complete safe sequence exists. Every process can finish without deadlock."
        : "No safe sequence exists from this state — granting would leave the system unsafe.",
    sequence,
    trace,
    procs,
  };
}

export function BankersAlgorithmSim() {
  const [avail, setAvail] = useState<[number, number, number]>([3, 3, 2]);
  const [reqProc, setReqProc] = useState("P1");
  const [req, setReq] = useState<[number, number, number]>([1, 0, 2]);

  const result = useMemo(
    () => evaluateBanker(avail, reqProc, req),
    [avail, reqProc, req],
  );

  return (
    <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#3c8c02] dark:text-[#74eb1f]">
            <ShieldCheck className="size-3.5" />
            Interactive Simulator · Module 5
          </p>
          <h3 className="mt-0.5 text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
            Banker&apos;s Algorithm Safety Checker
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setAvail([3, 3, 2]);
            setReqProc("P1");
            setReq([1, 0, 2]);
          }}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-white px-3 text-[12px] font-extrabold text-muted-foreground hover:text-foreground dark:border-border dark:bg-secondary"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </button>
      </div>

      {/* Controls: Available & Candidate Request */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-[#f6f7f9] p-3.5 dark:bg-secondary/50">
          <p className="font-mono text-[11px] font-bold uppercase text-muted-foreground">
            Initial Available [A, B, C]
          </p>
          <div className="mt-2 flex items-center gap-2">
            {(["A", "B", "C"] as const).map((label, idx) => (
              <label key={label} className="flex flex-1 items-center gap-1.5 text-[12px] font-extrabold">
                <span>{label}</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={avail[idx]}
                  onChange={(e) => {
                    const next = [...avail] as [number, number, number];
                    next[idx] = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                    setAvail(next);
                  }}
                  className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-2 text-center font-mono text-[13px] font-bold dark:border-border dark:bg-card"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#f6f7f9] p-3.5 dark:bg-secondary/50">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-bold uppercase text-muted-foreground">
              Test Request [A, B, C]
            </p>
            <select
              value={reqProc}
              onChange={(e) => setReqProc(e.target.value)}
              className="h-7 rounded-lg border border-[#e5e7eb] bg-white px-2 font-mono text-[12px] font-extrabold dark:border-border dark:bg-card"
            >
              {BANKER_PROCS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-2 flex items-center gap-2">
            {(["A", "B", "C"] as const).map((label, idx) => (
              <label key={label} className="flex flex-1 items-center gap-1.5 text-[12px] font-extrabold">
                <span>{label}</span>
                <input
                  type="number"
                  min={0}
                  max={9}
                  value={req[idx]}
                  onChange={(e) => {
                    const next = [...req] as [number, number, number];
                    next[idx] = Math.max(0, Math.min(9, Number(e.target.value) || 0));
                    setReq(next);
                  }}
                  className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-2 text-center font-mono text-[13px] font-bold dark:border-border dark:bg-card"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Status banner */}
      <div
        className={cn(
          "mt-4 rounded-xl border p-3.5 text-[13px] font-semibold",
          result.status === "safe"
            ? "border-emerald-400/60 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200"
            : "border-rose-400/60 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200",
        )}
      >
        <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider">
          {result.status === "safe"
            ? `SAFE — Sequence: < ${result.sequence.join(" → ")} >`
            : result.status === "unsafe"
              ? "UNSAFE — Potential Deadlock"
              : result.status === "wait"
                ? "REQUEST MUST WAIT"
                : "INVALID REQUEST"}
        </p>
        <p className="mt-1 opacity-90">{result.reason}</p>
      </div>

      {/* Matrix table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[#e5e7eb] font-mono text-[11px] text-muted-foreground dark:border-border">
              <th className="py-2 pr-3">Process</th>
              <th className="py-2 pr-3">Allocation (A,B,C)</th>
              <th className="py-2 pr-3">Max (A,B,C)</th>
              <th className="py-2">Need = Max − Alloc</th>
            </tr>
          </thead>
          <tbody className="font-mono font-semibold tabular-nums">
            {result.procs.map((p) => (
              <tr
                key={p.id}
                className={cn(
                  "border-b border-[#e5e7eb]/60 last:border-b-0 dark:border-border/60",
                  p.id === reqProc && req.some((v) => v > 0) && "bg-[#eefbe3]/50 dark:bg-[#58cc02]/10",
                )}
              >
                <td className="py-2 pr-3 font-extrabold">{p.id}</td>
                <td className="py-2 pr-3">[{p.alloc.join(", ")}]</td>
                <td className="py-2 pr-3">[{p.max.join(", ")}]</td>
                <td className="py-2 text-[#2b6b00] dark:text-[#74eb1f]">[{p.need.join(", ")}]</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. TLB & Multi-Level Paging Effective Access Time (Module 6 / 7)           */
/* -------------------------------------------------------------------------- */

export function TlbEatSim() {
  const [levels, setLevels] = useState(2);
  const [hitRatePct, setHitRatePct] = useState(95);
  const [tlbNs, setTlbNs] = useState(10);
  const [memNs, setMemNs] = useState(100);
  const [faultRateExp, setFaultRateExp] = useState(0); // 0 = off, else 10^-n

  const alpha = hitRatePct / 100;
  const hitTime = tlbNs + memNs;
  const missTime = tlbNs + (levels + 1) * memNs;
  const eatBase = alpha * hitTime + (1 - alpha) * missTime;

  const p = faultRateExp > 0 ? Math.pow(10, -faultRateExp) : 0;
  const pageFaultNs = 8_000_000; // 8 ms typical HDD/swap fault service
  const eatTotal = (1 - p) * eatBase + p * pageFaultNs;
  const slowdown = eatTotal / memNs;

  return (
    <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#3c8c02] dark:text-[#74eb1f]">
            <Zap className="size-3.5" />
            Interactive Simulator · Modules 6 &amp; 7
          </p>
          <h3 className="mt-0.5 text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
            TLB &amp; Multi-Level Paging EAT Calculator
          </h3>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-[#f1f5f9] p-1 dark:bg-muted">
          {[1, 2, 3, 4].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevels(lvl)}
              className={cn(
                "cursor-pointer rounded-lg px-2.5 py-1.5 text-[12px] font-extrabold transition-colors",
                levels === lvl
                  ? "bg-[#58cc02] text-[#123000]"
                  : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
              )}
            >
              {lvl}-lvl
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="rounded-xl bg-[#f6f7f9] p-3 text-[12px] font-extrabold dark:bg-secondary/50">
          <span>TLB Hit Rate: <span className="font-mono text-[#3c8c02] dark:text-[#74eb1f]">{hitRatePct}%</span></span>
          <input
            type="range"
            min={50}
            max={100}
            value={hitRatePct}
            onChange={(e) => setHitRatePct(Number(e.target.value))}
            className="mt-2 h-2 w-full accent-[#58cc02]"
          />
        </label>
        <label className="rounded-xl bg-[#f6f7f9] p-3 text-[12px] font-extrabold dark:bg-secondary/50">
          <span>TLB Lookup: <span className="font-mono text-[#3c8c02] dark:text-[#74eb1f]">{tlbNs} ns</span></span>
          <input
            type="range"
            min={1}
            max={50}
            value={tlbNs}
            onChange={(e) => setTlbNs(Number(e.target.value))}
            className="mt-2 h-2 w-full accent-[#58cc02]"
          />
        </label>
        <label className="rounded-xl bg-[#f6f7f9] p-3 text-[12px] font-extrabold dark:bg-secondary/50">
          <span>RAM Access: <span className="font-mono text-[#3c8c02] dark:text-[#74eb1f]">{memNs} ns</span></span>
          <input
            type="range"
            min={40}
            max={250}
            step={10}
            value={memNs}
            onChange={(e) => setMemNs(Number(e.target.value))}
            className="mt-2 h-2 w-full accent-[#58cc02]"
          />
        </label>
        <label className="rounded-xl bg-[#f6f7f9] p-3 text-[12px] font-extrabold dark:bg-secondary/50">
          <span>Page Fault Rate (8 ms)</span>
          <select
            value={faultRateExp}
            onChange={(e) => setFaultRateExp(Number(e.target.value))}
            className="mt-1.5 h-8 w-full rounded-lg border border-[#e5e7eb] bg-white px-2 font-mono text-[12px] font-bold dark:border-border dark:bg-card"
          >
            <option value={0}>0 (ignore faults)</option>
            <option value={6}>10⁻⁶ (1 in 1M)</option>
            <option value={5}>10⁻⁵ (1 in 100K)</option>
            <option value={4}>10⁻⁴ (1 in 10K)</option>
            <option value={3}>10⁻³ (1 in 1K)</option>
          </select>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">TLB Hit Path</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold tabular-nums">{hitTime} ns</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">TLB Miss ({levels + 1}×RAM)</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold tabular-nums">{missTime} ns</p>
        </div>
        <div className="rounded-xl border border-[#cdeeb0] bg-[#eefbe3] p-3 text-center dark:border-emerald-500/35 dark:bg-emerald-500/15">
          <p className="text-[11px] font-bold text-[#2b6b00] dark:text-emerald-300">Effective Access Time</p>
          <p className="mt-0.5 font-mono text-[15px] font-extrabold tabular-nums text-[#1f2430] dark:text-white">
            {eatTotal >= 1000 ? `${(eatTotal / 1000).toFixed(2)} µs` : `${eatTotal.toFixed(1)} ns`}
          </p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3 text-center dark:border-border dark:bg-secondary/40">
          <p className="text-[11px] font-bold text-muted-foreground">Slowdown vs Raw RAM</p>
          <p className={cn("mt-0.5 font-mono text-[15px] font-extrabold tabular-nums", slowdown > 2 ? "text-rose-600 dark:text-rose-400" : "text-[#1f2430] dark:text-foreground")}>
            {slowdown.toFixed(2)}×
          </p>
        </div>
      </div>

      <p className="mt-3 rounded-xl bg-[#f6f7f9] px-3.5 py-2 font-mono text-[11.5px] font-semibold text-muted-foreground dark:bg-secondary/40">
        EAT = ({alpha.toFixed(2)} × {hitTime}) + ({(1 - alpha).toFixed(2)} × {missTime}) = {eatBase.toFixed(1)} ns
        {p > 0 ? ` · with p = 10⁻${faultRateExp} fault rate → ${eatTotal.toFixed(1)} ns` : ""}
      </p>
    </section>
  );
}

export function LessonSimulator({ slug }: { slug: string }) {
  if (slug === "scheduling-algorithms" || slug === "scheduling-criteria") {
    return <CpuSchedulerSim />;
  }
  if (slug === "bankers-algorithm") {
    return <BankersAlgorithmSim />;
  }
  if (slug === "paging") {
    return <TlbEatSim />;
  }
  if (
    slug === "page-replacement-algorithms" ||
    slug === "intro-to-virtual-memory"
  ) {
    return <PageReplacementSim />;
  }
  if (slug === "disk-scheduling-algorithms" || slug === "disk-structure") {
    return <DiskSchedulerSim />;
  }
  return null;
}
