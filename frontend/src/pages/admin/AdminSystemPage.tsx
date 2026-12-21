import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  Clock3,
  Cookie,
  Database,
  GitBranch,
  RefreshCw,
  Rocket,
  ScrollText,
  Server,
  ServerCog,
} from "lucide-react";

import {
  AdminPageSkeleton,
  Metric,
  PageHeading,
  StatusDot,
} from "@/src/components/admin/AdminUi";
import {
  formatDateTime,
  formatNumber,
  formatRelative,
  formatUptime,
} from "@/lib/format";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  readAdminCache,
  readAdminCacheAt,
} from "@/lib/admin-cache";
import { getAdminCookieConsents, getAdminSystem } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { AdminCookieConsentsData, AdminSystem } from "@/lib/types";
import { cn } from "@/lib/utils";

const REFRESH_INTERVAL_MS = 30_000;
const SYSTEM_CACHE_KEY = ADMIN_CACHE_KEYS.system;

function methodTone(method: string): string {
  switch (method) {
    case "GET":
      return "text-sky-600 dark:text-sky-400";
    case "POST":
      return "text-[#2b6b00] dark:text-emerald-400";
    case "PATCH":
    case "PUT":
      return "text-[#8a5a00] dark:text-amber-400";
    case "DELETE":
      return "text-[#b42318] dark:text-destructive";
    default:
      return "text-[#6b7280] dark:text-muted-foreground";
  }
}

export function AdminSystemPage() {
  const { accessToken } = useAuth();
  const [system, setSystem] = useState<AdminSystem | null>(() =>
    readAdminCache<AdminSystem>(SYSTEM_CACHE_KEY),
  );
  const [consents, setConsents] = useState<AdminCookieConsentsData | null>(null);
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminSystem>(SYSTEM_CACHE_KEY) === null,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(() =>
    readAdminCacheAt(SYSTEM_CACHE_KEY),
  );

  const mountedRef = useRef(true);

  const load = useCallback(
    async (initial: boolean) => {
      if (!accessToken || !mountedRef.current) return;
      if (initial && readAdminCache(SYSTEM_CACHE_KEY) === null) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);
      try {
        const [result, consentResult] = await Promise.all([
          fetchAdminCached(
            SYSTEM_CACHE_KEY,
            () => getAdminSystem(accessToken),
            { maxAgeMs: initial ? 15_000 : 0 },
          ),
          getAdminCookieConsents(accessToken).catch(() => null),
        ]);
        if (!mountedRef.current) return;
        setSystem(result);
        if (consentResult) setConsents(consentResult);
        setLastUpdated(new Date());
      } catch (err) {
        if (!mountedRef.current) return;
        setError(
          err instanceof Error ? err.message : "Failed to load system status.",
        );
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [accessToken],
  );

  useEffect(() => {
    mountedRef.current = true;
    void load(true);
    const interval = window.setInterval(() => {
      if (!mountedRef.current) return;
      void load(false);
    }, REFRESH_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
    };
  }, [load]);

  const logs = useMemo(() => {
    if (!system) return [];
    return errorsOnly
      ? system.logs.entries.filter((entry) => entry.status >= 400)
      : system.logs.entries;
  }, [system, errorsOnly]);

  const frontendCommit = __BUILD_COMMIT__ || null;

  return (
    <div className="space-y-5 font-['Nunito',system-ui,sans-serif]">
      <PageHeading
        title="System"
        description="API health, database status, deployments, and recent errors."
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              <Clock3 className="size-3.5" />
              {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString()} · auto-refresh 30s`
                : "auto-refresh 30s"}
            </span>
            <button
              type="button"
              onClick={() => void load(false)}
              disabled={refreshing || loading}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:opacity-60 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  (refreshing || loading) && "animate-spin",
                )}
              />
              Refresh
            </button>
          </>
        }
      />

      {error ? (
        <div
          role="alert"
          className="rounded-[12px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[13px] font-bold text-[#b42318]"
        >
          {error}
        </div>
      ) : null}

      {loading && !system ? (
        <AdminPageSkeleton />
      ) : system ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  <Server className="size-3.5" />
                  API health
                </span>
                <StatusDot tone={error ? "error" : "ok"} />
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] text-[#1f2430] dark:text-foreground">
                {error ? "Down" : "Up"}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-solid border-[#eef0f3] pt-3 dark:border-border">
                <Metric
                  label="Uptime"
                  value={formatUptime(system.api.uptimeSeconds)}
                />
                <Metric
                  label="Runtime"
                  value={system.api.nodeVersion}
                  hint={`port ${system.api.port}`}
                />
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  <Database className="size-3.5" />
                  Database
                </span>
                <StatusDot
                  tone={
                    system.database.okTables === system.database.totalTables
                      ? "ok"
                      : system.database.reachable
                        ? "warn"
                        : "error"
                  }
                />
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] text-[#1f2430] dark:text-foreground">
                {system.database.reachable ? "Connected" : "Degraded"}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-solid border-[#eef0f3] pt-3 dark:border-border">
                <Metric
                  label="Latency"
                  value={
                    system.database.latencyMs !== null
                      ? `${system.database.latencyMs} ms`
                      : "—"
                  }
                  hint={system.database.host ?? "Supabase"}
                />
                <Metric
                  label="Tables"
                  value={`${system.database.okTables}/${system.database.totalTables}`}
                  hint="healthy"
                />
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  <ScrollText className="size-3.5" />
                  API errors
                </span>
                <StatusDot
                  tone={
                    system.logs.summary.errors === 0
                      ? "ok"
                      : system.logs.summary.errors <= 5
                        ? "warn"
                        : "error"
                  }
                />
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(system.logs.summary.errors)}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-solid border-[#eef0f3] pt-3 dark:border-border">
                <Metric
                  label="Requests"
                  value={formatNumber(system.logs.summary.total)}
                  hint="since start"
                />
                <Metric
                  label="Last error"
                  value={formatRelative(system.logs.summary.lastErrorAt)}
                />
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  <Rocket className="size-3.5" />
                  Backend build
                </span>
                <StatusDot tone="ok" />
              </div>
              <p className="mt-2 font-['DM_Mono','JetBrains_Mono',monospace] text-[24px] font-medium leading-[34px] text-[#1f2430] dark:text-foreground">
                {system.build.commitShort ?? "local"}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-solid border-[#eef0f3] pt-3 dark:border-border">
                <Metric
                  label="Source"
                  value={system.build.source}
                  hint={system.build.environment}
                />
                <Metric
                  label="Started"
                  value={formatRelative(system.build.startedAt)}
                  hint={`v${system.build.version}`}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
              <div>
                <h2 className="flex items-center gap-2 font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                  <ServerCog className="size-4 text-[#58cc02]" />
                  Health checks
                </h2>
                <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Runtime checks evaluated on every refresh.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                {system.checks.map((check) => (
                  <div
                    key={check.name}
                    className="flex items-start justify-between gap-3 rounded-[12px] border border-solid border-[#eef0f3] px-3.5 py-2.5 dark:border-border"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      {check.status === "ok" ? (
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#58cc02]" />
                      ) : (
                        <CircleAlert
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            check.status === "warn"
                              ? "text-[#8a5a00] dark:text-amber-400"
                              : "text-[#dc2626]",
                          )}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-extrabold text-[#1f2430] dark:text-foreground">
                          {check.name}
                        </p>
                        <p className="text-[12.5px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                          {check.detail}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-[8px] px-2.5 py-0.5 text-[11.5px] font-extrabold capitalize",
                        check.status === "ok"
                          ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                          : check.status === "warn"
                            ? "bg-[#fff4d6] text-[#8a5a00] dark:bg-amber-500/20 dark:text-amber-200"
                            : "bg-[#fef3f2] text-[#b42318] dark:bg-destructive/20 dark:text-red-300",
                      )}
                    >
                      {check.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
              <div>
                <h2 className="flex items-center gap-2 font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                  <GitBranch className="size-4 text-[#58cc02]" />
                  Builds &amp; deployments
                </h2>
                <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Commit metadata reported by each runtime. Live deploy status
                  needs Vercel/Render API tokens.
                </p>
              </div>
              <div className="mt-4 space-y-3">
                <div className="rounded-[12px] border border-solid border-[#eef0f3] p-4 dark:border-border">
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                      {__BUILD_ENV__ === "production"
                        ? "Frontend (Vercel)"
                        : "Frontend"}
                    </p>
                    <span className="rounded-[8px] bg-[#f3f4f6] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#4b5263] dark:bg-muted dark:text-muted-foreground">
                      {__BUILD_ENV__}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Metric
                      label="Commit"
                      value={frontendCommit ? frontendCommit.slice(0, 7) : "local"}
                      hint={frontendCommit ? "git sha" : "dev build"}
                    />
                    <Metric
                      label="Built"
                      value={formatRelative(__BUILD_TIME__)}
                      hint={formatDateTime(__BUILD_TIME__)}
                    />
                  </div>
                </div>

                <div className="rounded-[12px] border border-solid border-[#eef0f3] p-4 dark:border-border">
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                      {system.build.source === "render"
                        ? "Backend (Render)"
                        : system.build.source === "cloudflare"
                          ? "Backend (Cloudflare Workers)"
                          : "Backend"}
                    </p>
                    <span className="rounded-[8px] bg-[#f3f4f6] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#4b5263] dark:bg-muted dark:text-muted-foreground">
                      {system.build.environment}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Metric
                      label="Commit"
                      value={system.build.commitShort ?? "local"}
                      hint={`source: ${system.build.source}`}
                    />
                    <Metric
                      label="Started"
                      value={formatRelative(system.build.startedAt)}
                      hint={formatDateTime(system.build.startedAt)}
                    />
                  </div>
                </div>

                <p className="text-[12.5px] font-semibold leading-relaxed text-[#6b7280] dark:text-muted-foreground">
                  To surface live deployment states, set{" "}
                  <code className="rounded bg-[#e5e7eb]/70 px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2430] dark:bg-muted dark:text-foreground">
                    VERCEL_TOKEN
                  </code>
                  ,{" "}
                  <code className="rounded bg-[#e5e7eb]/70 px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2430] dark:bg-muted dark:text-foreground">
                    VERCEL_PROJECT_ID
                  </code>
                  ,{" "}
                  <code className="rounded bg-[#e5e7eb]/70 px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2430] dark:bg-muted dark:text-foreground">
                    RENDER_API_KEY
                  </code>
                  , and{" "}
                  <code className="rounded bg-[#e5e7eb]/70 px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2430] dark:bg-muted dark:text-foreground">
                    RENDER_SERVICE_ID
                  </code>{" "}
                  on the backend.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
            <div>
              <h2 className="flex items-center gap-2 font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                <Database className="size-4 text-[#58cc02]" />
                Database tables
              </h2>
              <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                {system.database.okTables} of {system.database.totalTables}{" "}
                tables healthy ·{" "}
                {formatNumber(
                  system.database.tables.reduce(
                    (sum, table) => sum + (table.count ?? 0),
                    0,
                  ),
                )}{" "}
                total rows.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              {system.database.tables.map((table) => (
                <div
                  key={table.name}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-solid border-[#eef0f3] px-3.5 py-2.5 dark:border-border"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {table.status === "ok" ? (
                      <CircleCheck className="size-4 shrink-0 text-[#58cc02]" />
                    ) : (
                      <CircleAlert className="size-4 shrink-0 text-[#dc2626]" />
                    )}
                    <span className="truncate font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2430] dark:text-foreground">
                      {table.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-[13px]">
                    {table.error ? (
                      <span
                        className="max-w-[180px] truncate font-bold text-[#b42318] dark:text-destructive"
                        title={table.error}
                      >
                        {table.error}
                      </span>
                    ) : (
                      <span className="font-bold tabular-nums text-[#4b5263] dark:text-muted-foreground">
                        {formatNumber(table.count ?? 0)} rows
                      </span>
                    )}
                    <span className="w-14 text-right font-semibold tabular-nums text-[#6b7280] dark:text-muted-foreground">
                      {table.latencyMs !== null ? `${table.latencyMs}ms` : "—"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                  <ScrollText className="size-4 text-[#58cc02]" />
                  System logs
                </h2>
                <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Last {system.logs.summary.logged} API requests (newest first).{" "}
                  {formatNumber(system.logs.summary.errors)} failed since start.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setErrorsOnly((value) => !value)}
                className={cn(
                  "inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[10px] px-3.5 text-[13px] font-extrabold transition-colors",
                  errorsOnly
                    ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "border border-solid border-[#e5e7eb] bg-white text-[#1f2430] hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted",
                )}
              >
                {errorsOnly ? "Showing errors only" : "Errors only"}
              </button>
            </div>

            <div className="mt-5">
              {logs.length === 0 ? (
                <p className="rounded-[12px] border border-dashed border-[#e5e7eb] px-3 py-8 text-center text-[14px] font-semibold text-[#6b7280] dark:border-border dark:text-muted-foreground">
                  {errorsOnly
                    ? "No failed API calls recorded."
                    : "No API requests logged yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left">
                    <thead className="border-b border-solid border-[#eef0f3] text-[12px] font-extrabold text-[#6b7280] dark:border-border dark:text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5">Time</th>
                        <th className="px-3 py-2.5">Method</th>
                        <th className="px-3 py-2.5">Path</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Duration</th>
                        <th className="px-3 py-2.5">User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef0f3] dark:divide-border">
                      {logs.map((entry) => (
                        <tr key={entry.id} className="align-middle">
                          <td className="whitespace-nowrap px-3 py-2.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                            {formatDateTime(entry.timestamp)}
                          </td>
                          <td
                            className={cn(
                              "px-3 py-2.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] font-medium",
                              methodTone(entry.method),
                            )}
                          >
                            {entry.method}
                          </td>
                          <td
                            className="max-w-[280px] truncate px-3 py-2.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] font-medium text-[#1f2430] dark:text-foreground"
                            title={entry.path}
                          >
                            {entry.path}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                "rounded-[8px] px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums",
                                entry.status >= 500
                                  ? "bg-[#fef3f2] text-[#b42318] dark:bg-destructive/20 dark:text-red-300"
                                  : entry.status >= 400
                                    ? "bg-[#fff4d6] text-[#8a5a00] dark:bg-amber-500/20 dark:text-amber-200"
                                    : "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300",
                              )}
                            >
                              {entry.status}
                            </span>
                            {entry.message ? (
                              <p
                                className="mt-0.5 max-w-[220px] truncate text-[12px] font-semibold text-[#b42318] dark:text-destructive"
                                title={entry.message}
                              >
                                {entry.message}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-3 py-2.5 text-[13px] font-semibold tabular-nums text-[#6b7280] dark:text-muted-foreground">
                            {entry.durationMs}ms
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-2.5 text-[13px] font-semibold text-[#4b5263] dark:text-muted-foreground">
                            {entry.email ?? "anonymous"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                  <Cookie className="size-4 text-[#58cc02]" />
                  Collected Cookie Consents
                </h2>
                <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Privacy choices saved by visitors and signed-in users.
                </p>
              </div>
              <span className="shrink-0 rounded-[8px] bg-[#f3f4f6] px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums text-[#4b5263] dark:bg-muted dark:text-muted-foreground">
                {consents?.summary.total ?? 0} recorded
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Metric
                  label="Total Saved"
                  value={formatNumber(consents?.summary.total ?? 0)}
                />
                <Metric
                  label="Accepted All"
                  value={formatNumber(consents?.summary.acceptAll ?? 0)}
                />
                <Metric
                  label="Essential Only"
                  value={formatNumber(consents?.summary.rejectNonEssential ?? 0)}
                />
                <Metric
                  label="Preferences On"
                  value={formatNumber(consents?.summary.preferencesEnabled ?? 0)}
                />
                <Metric
                  label="Analytics On"
                  value={formatNumber(consents?.summary.analyticsEnabled ?? 0)}
                />
              </div>

              {consents && consents.recent.length > 0 ? (
                <div className="overflow-x-auto rounded-[12px] border border-solid border-[#eef0f3] dark:border-border">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-solid border-[#eef0f3] bg-[#f6f7f9] text-[12px] font-extrabold text-[#6b7280] dark:border-border dark:bg-muted/40 dark:text-muted-foreground">
                        <th className="px-3.5 py-2.5">Visitor / User</th>
                        <th className="px-3.5 py-2.5">Action</th>
                        <th className="px-3.5 py-2.5">Categories</th>
                        <th className="px-3.5 py-2.5">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef0f3] dark:divide-border">
                      {consents.recent.slice(0, 10).map((item) => (
                        <tr key={item.visitorId} className="align-middle">
                          <td className="px-3.5 py-2.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] font-medium text-[#1f2430] dark:text-foreground">
                            {item.userEmail ?? `${item.visitorId.slice(0, 12)}…`}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span className="rounded-[8px] bg-[#f3f4f6] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#4b5263] dark:bg-muted dark:text-muted-foreground">
                              {item.action.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-[13px] font-semibold text-[#4b5263] dark:text-muted-foreground">
                            Essential
                            {item.preferences ? ", Preferences" : ""}
                            {item.analytics ? ", Analytics" : ""}
                          </td>
                          <td className="px-3.5 py-2.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                            {formatRelative(item.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-[13.5px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  No visitor cookie choices collected on this worker yet.
                </p>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
