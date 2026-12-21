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

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
      return "text-emerald-600 dark:text-emerald-400";
    case "PATCH":
    case "PUT":
      return "text-amber-600 dark:text-amber-400";
    case "DELETE":
      return "text-destructive";
    default:
      return "text-muted-foreground";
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
    <div className="space-y-6">
      <PageHeading
        title="System"
        description="API health, database status, deployments, and recent errors."
        actions={
          <>
            <div className="text-right text-[11px] leading-tight text-muted-foreground">
              <p className="inline-flex items-center gap-1">
                <Clock3 className="size-3" />
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString()
                  : "waiting for data"}
              </p>
              <p>auto-refresh 30s</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load(false)}
              disabled={refreshing || loading}
              className="h-10 rounded-[10px] border-[#e5e7eb] bg-white px-4 font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  (refreshing || loading) && "animate-spin",
                )}
              />
              Refresh
            </Button>
          </>
        }
      />

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      {loading && !system ? (
        <AdminPageSkeleton />
      ) : system ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Server className="size-3.5" />
                    API health
                  </span>
                  <StatusDot tone={error ? "error" : "ok"} />
                </CardDescription>
                <CardTitle className="text-xl">
                  {error ? "Down" : "Up"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Uptime"
                  value={formatUptime(system.api.uptimeSeconds)}
                />
                <Metric
                  label="Node"
                  value={system.api.nodeVersion}
                  hint={`port ${system.api.port}`}
                />
              </CardContent>
            </Card>

            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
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
                </CardDescription>
                <CardTitle className="text-xl">
                  {system.database.reachable ? "Connected" : "Degraded"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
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
              </CardContent>
            </Card>

            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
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
                </CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(system.logs.summary.errors)}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Requests"
                  value={formatNumber(system.logs.summary.total)}
                  hint="since start"
                />
                <Metric
                  label="Last error"
                  value={formatRelative(system.logs.summary.lastErrorAt)}
                />
              </CardContent>
            </Card>

            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Rocket className="size-3.5" />
                    Backend build
                  </span>
                  <StatusDot tone="ok" />
                </CardDescription>
                <CardTitle className="font-mono text-xl">
                  {system.build.commitShort ?? "local"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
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
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ServerCog className="size-4" />
                  Health checks
                </CardTitle>
                <CardDescription>
                  Runtime checks evaluated on every refresh.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {system.checks.map((check) => (
                  <div
                    key={check.name}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      {check.status === "ok" ? (
                        <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <CircleAlert
                          className={cn(
                            "mt-0.5 size-3.5 shrink-0",
                            check.status === "warn"
                              ? "text-amber-500"
                              : "text-destructive",
                          )}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium">{check.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {check.detail}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={check.status === "ok" ? "outline" : "destructive"}
                      className="shrink-0 text-[10px] capitalize"
                    >
                      {check.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitBranch className="size-4" />
                  Builds & deployments
                </CardTitle>
                <CardDescription>
                  Commit metadata reported by each runtime. Live deploy status
                  needs Vercel/Render API tokens.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">
                      {__BUILD_ENV__ === "production"
                        ? "Frontend (Vercel)"
                        : "Frontend"}
                    </p>
                    <Badge variant="outline" className="text-[10px]">
                      {__BUILD_ENV__}
                    </Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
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

                <div className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">
                      {system.build.source === "render"
                        ? "Backend (Render)"
                        : system.build.source === "cloudflare"
                          ? "Backend (Cloudflare Workers)"
                          : "Backend"}
                    </p>
                    <Badge variant="outline" className="text-[10px]">
                      {system.build.environment}
                    </Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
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

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  To surface live deployment states, set{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                    VERCEL_TOKEN
                  </code>
                  ,{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                    VERCEL_PROJECT_ID
                  </code>
                  ,{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                    RENDER_API_KEY
                  </code>
                  , and{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                    RENDER_SERVICE_ID
                  </code>{" "}
                  on the backend.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4" />
                Database tables
              </CardTitle>
              <CardDescription>
                {system.database.okTables} of {system.database.totalTables}{" "}
                tables healthy · {formatNumber(system.database.tables.reduce((sum, table) => sum + (table.count ?? 0), 0))}{" "}
                total rows.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {system.database.tables.map((table) => (
                <div
                  key={table.name}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {table.status === "ok" ? (
                      <CircleCheck className="size-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <CircleAlert className="size-3.5 shrink-0 text-destructive" />
                    )}
                    <span className="truncate font-mono text-xs">
                      {table.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs">
                    {table.error ? (
                      <span
                        className="max-w-[180px] truncate text-destructive"
                        title={table.error}
                      >
                        {table.error}
                      </span>
                    ) : (
                      <span className="tabular-nums text-muted-foreground">
                        {formatNumber(table.count ?? 0)} rows
                      </span>
                    )}
                    <span className="w-12 text-right tabular-nums text-muted-foreground">
                      {table.latencyMs !== null ? `${table.latencyMs}ms` : "—"}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <ScrollText className="size-4" />
                    System logs
                  </CardTitle>
                  <CardDescription>
                    Last {system.logs.summary.logged} API requests (newest
                    first). {formatNumber(system.logs.summary.errors)} failed
                    since start.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={errorsOnly ? "default" : "outline"}
                  onClick={() => setErrorsOnly((value) => !value)}
                >
                  {errorsOnly ? "Showing errors only" : "Errors only"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border/70 px-3 py-8 text-center text-xs text-muted-foreground">
                  {errorsOnly
                    ? "No failed API calls recorded."
                    : "No API requests logged yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="border-b border-border/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Time</th>
                        <th className="px-3 py-2 font-medium">Method</th>
                        <th className="px-3 py-2 font-medium">Path</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Duration</th>
                        <th className="px-3 py-2 font-medium">User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {logs.map((entry) => (
                        <tr key={entry.id}>
                          <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">
                            {formatDateTime(entry.timestamp)}
                          </td>
                          <td
                            className={cn(
                              "px-3 py-2 font-mono text-[11px] font-semibold",
                              methodTone(entry.method),
                            )}
                          >
                            {entry.method}
                          </td>
                          <td
                            className="max-w-[280px] truncate px-3 py-2 font-mono text-[11px]"
                            title={entry.path}
                          >
                            {entry.path}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              variant={
                                entry.status >= 500
                                  ? "destructive"
                                  : entry.status >= 400
                                    ? "secondary"
                                    : "outline"
                              }
                              className="tabular-nums text-[10px]"
                            >
                              {entry.status}
                            </Badge>
                            {entry.message ? (
                              <p
                                className="mt-0.5 max-w-[220px] truncate text-[10px] text-destructive"
                                title={entry.message}
                              >
                                {entry.message}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {entry.durationMs}ms
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-2 text-muted-foreground">
                            {entry.email ?? "anonymous"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Cookie className="size-4 text-primary" />
                    Collected Cookie Consents
                  </CardTitle>
                  <CardDescription>
                    Privacy choices saved by visitors and signed-in users.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-[11px] tabular-nums">
                  {consents?.summary.total ?? 0} recorded
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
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
                <div className="overflow-x-auto rounded-xl border border-border/70">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <th className="px-3 py-2 font-medium">Visitor / User</th>
                        <th className="px-3 py-2 font-medium">Action</th>
                        <th className="px-3 py-2 font-medium">Categories</th>
                        <th className="px-3 py-2 font-medium">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {consents.recent.slice(0, 10).map((item) => (
                        <tr key={item.visitorId}>
                          <td className="px-3 py-2 font-mono text-[11px]">
                            {item.userEmail ?? `${item.visitorId.slice(0, 12)}…`}
                          </td>
                          <td className="px-3 py-2">
                            <Badge variant="secondary" className="text-[10px]">
                              {item.action.replace(/_/g, " ")}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            Essential
                            {item.preferences ? ", Preferences" : ""}
                            {item.analytics ? ", Analytics" : ""}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {formatRelative(item.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No visitor cookie choices collected on this worker yet.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
