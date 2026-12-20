import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";

import {
  AdminPageSkeleton,
  PageHeading,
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
  },
  {
    to: "/admin/analytics",
    label: "Analytics",
    description: "Signups, progress, and usage",
  },
  {
    to: "/admin/system",
    label: "System",
    description: "API health, logs, and builds",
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

  const dbHealthy =
    overview &&
    overview.database.reachable &&
    overview.database.okTables === overview.database.totalTables;

  return (
    <div className="space-y-5 font-['Nunito',system-ui,sans-serif]">
      <PageHeading
        title="Admin Dashboard"
        description="API, database, and learner health at a glance."
        actions={
          <>
            <span className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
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

      {loading && !overview ? (
        <AdminPageSkeleton />
      ) : overview ? (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Backend API */}
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Backend API
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[12px] font-extrabold",
                    error ? "text-[#b42318]" : "text-[#2b6b00] dark:text-emerald-300",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      error ? "bg-[#dc2626]" : "bg-[#58cc02]",
                    )}
                  />
                  {error ? "Unreachable" : "Operational"}
                </span>
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] text-[#1f2430] dark:text-foreground">
                {error ? "Down" : "Up"}
              </p>
              <div className="mt-4 space-y-1.5 border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Latency
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {apiLatencyMs !== null ? `${apiLatencyMs} ms` : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Uptime (v{overview.api.version})
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatUptime(overview.api.uptimeSeconds)}
                  </span>
                </div>
              </div>
            </div>

            {/* Database */}
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Database
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[12px] font-extrabold",
                    overview.database.reachable
                      ? dbHealthy
                        ? "text-[#2b6b00] dark:text-emerald-300"
                        : "text-[#8a5a00] dark:text-amber-300"
                      : "text-[#b42318]",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      overview.database.reachable
                        ? dbHealthy
                          ? "bg-[#58cc02]"
                          : "bg-[#ffc800]"
                        : "bg-[#dc2626]",
                    )}
                  />
                  {overview.database.reachable ? "Connected" : "Degraded"}
                </span>
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] text-[#1f2430] dark:text-foreground">
                {dbHealthy ? "Healthy" : overview.database.reachable ? "Check" : "Down"}
              </p>
              <div className="mt-4 space-y-1.5 border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Query ({overview.database.host ?? "Supabase"})
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {overview.database.latencyMs !== null
                      ? `${overview.database.latencyMs} ms`
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Tables healthy
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {overview.database.okTables} of {overview.database.totalTables}
                  </span>
                </div>
              </div>
            </div>

            {/* Live users */}
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Live users
                </span>
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(overview.users.live)} online
              </p>
              <div className="mt-4 space-y-1.5 border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Away (last 10 min)
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.users.away)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Total accounts
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.users.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Learners */}
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Learners
                </span>
              </div>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(overview.users.confirmed)} confirmed
              </p>
              <div className="mt-4 space-y-1.5 border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    New in 24h
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.users.newLast24h)} ({overview.users.newLast7d} this week)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Admins ({overview.users.unconfirmed} unconfirmed)
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.users.admins)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Quick Link Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            {QUICK_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white px-5 py-4 transition-colors hover:border-[#58cc02] hover:bg-[#eefbe3]/30 dark:border-border dark:bg-card dark:hover:bg-muted"
              >
                <p className="text-[16px] font-extrabold text-[#1f2430] dark:text-foreground">
                  {link.label}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  {link.description}
                </p>
              </Link>
            ))}
          </div>

          {/* Live sessions & Recent accounts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
                Live sessions
              </h2>
              <p className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                Active in the last 10 minutes
              </p>

              <div className="mt-4 divide-y divide-[#eef0f3] dark:divide-border">
                {overview.liveUsers.length === 0 ? (
                  <p className="py-8 text-center text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                    No active sessions in the last 10 minutes.
                  </p>
                ) : (
                  overview.liveUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "size-2.5 shrink-0 rounded-full",
                            user.status === "live"
                              ? "bg-[#58cc02]"
                              : "bg-[#ffc800]",
                          )}
                        />
                        <span className="truncate text-[14px] font-bold text-[#1f2430] dark:text-foreground">
                          {user.email ?? "unknown user"}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {user.isAdmin ? (
                          <span className="rounded-[8px] bg-[#f1eaff] px-2 py-0.5 text-[11px] font-extrabold text-[#5b2bb5] dark:bg-purple-500/20 dark:text-purple-200">
                            Admin
                          </span>
                        ) : null}
                        <span className="text-[13px] font-semibold tabular-nums text-[#6b7280] dark:text-muted-foreground">
                          {user.status === "live"
                            ? `active ${user.idleSeconds}s ago`
                            : `idle ${Math.floor(user.idleSeconds / 60)}m`}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
                Recent accounts
              </h2>
              <p className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                Newest sign-ups and last activity
              </p>

              <div className="mt-4 divide-y divide-[#eef0f3] dark:divide-border">
                {overview.recentUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <span className="min-w-0 truncate text-[14px] font-bold text-[#1f2430] dark:text-foreground">
                      {user.email ?? "unknown user"}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground sm:inline">
                        seen {formatRelative(user.lastSignInAt)}
                      </span>
                      {user.isAdmin ? (
                        <span className="rounded-[8px] bg-[#f1eaff] px-2 py-0.5 text-[11px] font-extrabold text-[#5b2bb5] dark:bg-purple-500/20 dark:text-purple-200">
                          Admin
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "rounded-[8px] px-2 py-0.5 text-[11px] font-extrabold",
                          user.confirmed
                            ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-[#fff4d6] text-[#8a5a00] dark:bg-amber-500/20 dark:text-amber-200",
                        )}
                      >
                        {user.confirmed ? "Confirmed" : "Pending"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Curriculum & Backend build */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
                Curriculum
              </h2>
              <div className="mt-3 space-y-2 border-t border-solid border-[#eef0f3] pt-3 text-[14px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Modules
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.curriculum.modules)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Lessons
                  </span>
                  <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                    {formatNumber(overview.curriculum.lessons)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
                Backend build
              </h2>
              <div className="mt-3 space-y-2 border-t border-solid border-[#eef0f3] pt-3 text-[14px] dark:border-border">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Commit
                  </span>
                  <span className="font-['DM_Mono','JetBrains_Mono',monospace] font-medium text-[#1f2430] dark:text-foreground">
                    {overview.build.commitShort
                      ? overview.build.commitShort
                      : "local"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                    Started
                  </span>
                  <span className="font-extrabold text-[#1f2430] dark:text-foreground">
                    {formatRelative(overview.build.startedAt)} ·{" "}
                    {overview.build.environment}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-[16px] border border-dashed border-[#e5e7eb] bg-white px-4 py-10 text-center text-[14px] font-semibold text-[#6b7280] dark:border-border dark:bg-card dark:text-muted-foreground">
          No overview data available yet.
        </div>
      )}
    </div>
  );
}
