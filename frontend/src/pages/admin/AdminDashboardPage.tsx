import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Clock3,
  Database,
  RefreshCw,
  Server,
  ServerCog,
  Users,
  Wifi,
  WifiOff,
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
import { formatNumber, formatRelative, formatUptime } from "@/lib/format";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  readAdminCache,
  readAdminCacheAt,
} from "@/lib/admin-cache";
import { getAdminOverview } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { AdminOverview } from "@/lib/types";
import { cn } from "@/lib/utils";

const REFRESH_INTERVAL_MS = 30_000;
const OVERVIEW_CACHE_KEY = ADMIN_CACHE_KEYS.overview;

const QUICK_LINKS = [
  {
    to: "/admin/users",
    label: "User management",
    description: "Accounts, roles, and activity",
    icon: Users,
  },
  {
    to: "/admin/analytics",
    label: "Analytics",
    description: "Signups, progress, and usage",
    icon: BarChart3,
  },
  {
    to: "/admin/system",
    label: "System",
    description: "API health, logs, and builds",
    icon: ServerCog,
  },
];

export function AdminDashboardPage() {
  const { accessToken } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(() =>
    readAdminCache<AdminOverview>(OVERVIEW_CACHE_KEY),
  );
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminOverview>(OVERVIEW_CACHE_KEY) === null,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiLatencyMs, setApiLatencyMs] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(() =>
    readAdminCacheAt(OVERVIEW_CACHE_KEY),
  );

  const mountedRef = useRef(true);

  const load = useCallback(
    async (initial: boolean) => {
      if (!accessToken || !mountedRef.current) return;
      if (initial && readAdminCache(OVERVIEW_CACHE_KEY) === null) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const startedAt = performance.now();
      try {
        const data = await fetchAdminCached(
          OVERVIEW_CACHE_KEY,
          () => getAdminOverview(accessToken),
          { maxAgeMs: initial ? 15_000 : 0 },
        );
        if (!mountedRef.current) return;
        setOverview(data);
        setApiLatencyMs(Math.round(performance.now() - startedAt));
        setLastUpdated(new Date());
      } catch (err) {
        if (!mountedRef.current) return;
        setError(
          err instanceof Error ? err.message : "Failed to load overview.",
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

  const dbTone =
    overview && overview.database.reachable
      ? overview.database.okTables === overview.database.totalTables
        ? "ok"
        : "warn"
      : overview
        ? "error"
        : "warn";

  return (
    <div className="space-y-6">
      <PageHeading
        title="Admin Dashboard"
        description="API, database, and learner health at a glance."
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

      {loading && !overview ? (
        <AdminPageSkeleton />
      ) : overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Server className="size-3.5" />
                    Backend API
                  </span>
                  <StatusDot tone={error ? "error" : "ok"} />
                </CardDescription>
                <CardTitle className="text-xl">
                  {error ? "Unreachable" : "Operational"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Latency"
                  value={apiLatencyMs !== null ? `${apiLatencyMs} ms` : "—"}
                  hint="round trip"
                />
                <Metric
                  label="Uptime"
                  value={formatUptime(overview.api.uptimeSeconds)}
                  hint={`v${overview.api.version}`}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Database className="size-3.5" />
                    Database
                  </span>
                  <StatusDot tone={dbTone} />
                </CardDescription>
                <CardTitle className="text-xl">
                  {overview.database.reachable ? "Connected" : "Degraded"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Query"
                  value={
                    overview.database.latencyMs !== null
                      ? `${overview.database.latencyMs} ms`
                      : "—"
                  }
                  hint={overview.database.host ?? "Supabase"}
                />
                <Metric
                  label="Tables"
                  value={`${overview.database.okTables}/${overview.database.totalTables}`}
                  hint="healthy"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Activity className="size-3.5" />
                    Live users
                  </span>
                  <StatusDot tone={overview.users.live > 0 ? "ok" : "warn"} />
                </CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(overview.users.live)}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Away"
                  value={formatNumber(overview.users.away)}
                  hint="last 10 min"
                />
                <Metric
                  label="Total"
                  value={formatNumber(overview.users.total)}
                  hint="accounts"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-3.5" />
                    Learners
                  </span>
                  <StatusDot tone="ok" />
                </CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(overview.users.confirmed)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    confirmed
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="New 24h"
                  value={formatNumber(overview.users.newLast24h)}
                  hint={`${overview.users.newLast7d} this week`}
                />
                <Metric
                  label="Admins"
                  value={formatNumber(overview.users.admins)}
                  hint={`${overview.users.unconfirmed} unconfirmed`}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {QUICK_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="group rounded-xl border border-border/60 bg-card p-4 transition-colors hover:border-border hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground group-hover:text-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span className="text-xs text-muted-foreground transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold">{link.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {link.description}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {overview.users.live > 0 ? (
                    <Wifi className="size-4" />
                  ) : (
                    <WifiOff className="size-4" />
                  )}
                  Live sessions
                </CardTitle>
                <CardDescription>
                  Authenticated requests and a 60s heartbeat from the app.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {overview.liveUsers.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
                    No active sessions in the last 10 minutes.
                  </p>
                ) : (
                  overview.liveUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusDot
                          tone={user.status === "live" ? "ok" : "warn"}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">
                            {user.email ?? "unknown user"}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {user.status === "live"
                              ? `active ${user.idleSeconds}s ago`
                              : `idle ${Math.floor(user.idleSeconds / 60)}m`}
                          </p>
                        </div>
                      </div>
                      {user.isAdmin ? (
                        <Badge variant="secondary" className="text-[10px]">
                          admin
                        </Badge>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="size-4" />
                  Recent accounts
                </CardTitle>
                <CardDescription>
                  Newest Supabase auth users and their last sign-in.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {overview.recentUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">
                        {user.email ?? "unknown user"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        last seen {formatRelative(user.lastSignInAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {user.isAdmin ? (
                        <Badge variant="secondary" className="text-[10px]">
                          admin
                        </Badge>
                      ) : null}
                      <Badge
                        variant={user.confirmed ? "outline" : "destructive"}
                        className="text-[10px]"
                      >
                        {user.confirmed ? "confirmed" : "pending"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Curriculum</CardTitle>
                <CardDescription>
                  Managed in code, not from the admin console.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Modules"
                  value={formatNumber(overview.curriculum.modules)}
                  hint="backend/src/data"
                />
                <Metric
                  label="Lessons"
                  value={formatNumber(overview.curriculum.lessons)}
                  hint="frontend/content/lessons"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Backend build</CardTitle>
                <CardDescription>
                  Current running instance and deployment commit.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Metric
                  label="Commit"
                  value={
                    overview.build.commitShort
                      ? overview.build.commitShort
                      : "local"
                  }
                  hint={`source: ${overview.build.source}`}
                />
                <Metric
                  label="Started"
                  value={formatRelative(overview.build.startedAt)}
                  hint={overview.build.environment}
                />
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border/70 px-4 py-10 text-center text-sm text-muted-foreground">
          No overview data available yet.
        </div>
      )}
    </div>
  );
}
