import { ArrowDown, Cpu, Database, HardDrive, Layers3, Network } from "lucide-react";

const systemLayers = [
  { icon: Layers3, label: "Processes", detail: "run & schedule" },
  { icon: Database, label: "Memory", detail: "map & protect" },
  { icon: HardDrive, label: "Storage", detail: "read & persist" },
  { icon: Network, label: "Devices", detail: "send & receive" },
];

export function LearnHero() {
  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-gradient-to-b from-[#f2f6fc] via-[#eff4fc] to-[#eaf1fb] dark:from-[#0f172a] dark:via-[#111c33] dark:to-[#13203b]">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[520px] -translate-x-1/2 rounded-full bg-blue-300/25 blur-3xl dark:bg-blue-500/15" />

      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-8 px-4 pb-10 pt-8 sm:px-6 lg:grid-cols-[1fr_auto] lg:px-8 lg:pb-12 lg:pt-12">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-accent-foreground shadow-xs">
            <Cpu className="size-3.5 text-primary" />
            The systems learning path
          </span>
          <h1 className="mt-4 text-balance text-4xl font-medium tracking-[-0.03em] sm:text-5xl">
            Learn Operating Systems
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Follow the ideas beneath the interface—from processes and memory to
            files, networks, and the hardware they rely on.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="hidden w-[21rem] rounded-[24px] border border-border/80 bg-card p-4 shadow-sm lg:block"
        >
          <div className="flex items-center justify-between border-b border-border/80 pb-3">
            <span className="text-xs font-semibold">One connected system</span>
            <span className="font-mono text-[9px] text-muted-foreground">01 — 04</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {systemLayers.map(({ icon: Icon, label, detail }, index) => (
              <div
                key={label}
                className="rounded-2xl border border-border/70 bg-muted p-3"
              >
                <div className="flex items-center justify-between">
                  <Icon className="size-4 text-primary" />
                  <span className="font-mono text-[9px] text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium">{label}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
            <span>abstraction</span>
            <ArrowDown className="size-3" />
            <span className="font-medium text-primary">mechanism</span>
          </div>
        </div>
      </div>
    </section>
  );
}
