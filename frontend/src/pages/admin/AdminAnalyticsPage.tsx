import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

import {
  AdminPageSkeleton,
  PageHeading,
} from "@/src/components/admin/AdminUi";
import { formatDate, formatNumber, formatRelative } from "@/lib/format";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  readAdminCache,
} from "@/lib/admin-cache";
import { getAdminAnalytics } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { AdminAnalytics } from "@/lib/types";
import { cn } from "@/lib/utils";

const ANALYTICS_CACHE_KEY = ADMIN_CACHE_KEYS.analytics;

export function AdminAnalyticsPage() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<AdminAnalytics | null>(() =>
    readAdminCache<AdminAnalytics>(ANALYTICS_CACHE_KEY),
  );
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminAnalytics>(ANALYTICS_CACHE_KEY) === null,
  );
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (force = false) => {
      if (!accessToken) return;
      const reqId = ++requestIdRef.current;
      setLoading(readAdminCache(ANALYTICS_CACHE_KEY) === null);
      setError(null);
      try {
        const result = await fetchAdminCached(
          ANALYTICS_CACHE_KEY,
          () => getAdminAnalytics(accessToken),
          { maxAgeMs: force ? 0 : 15_000 },
        );
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setData(result);
      } catch (err) {
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setError(
          err instanceof Error ? err.message : "Failed to load analytics.",
        );
      } finally {
        if (mountedRef.current && reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [accessToken],
  );

  useEffect(() => {
    mountedRef.current = true;
    void load(false);
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const peak = data
    ? Math.max(1, ...data.signupsByDay.map((day) => day.count))
    : 1;
  const totalSignups30d = data
    ? data.signupsByDay.reduce((sum, day) => sum + day.count, 0)
    : 0;

  return (
    <div className="space-y-5 font-['Nunito',system-ui,sans-serif]">
      <PageHeading
        title="Analytics"
        description="Signups, engagement, and learning progress across the course."
        actions={
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={loading}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:opacity-60 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </button>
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

      {loading && !data ? (
        <AdminPageSkeleton />
      ) : data ? (
        <>
          {/* Top 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Total users
              </p>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.users.total)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Confirmed
                </span>
                <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                  {formatNumber(data.users.confirmed)} · {data.users.admins}{" "}
                  admin{data.users.admins === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Active users, last 7 days
              </p>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.users.active7d)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Last 30 days
                </span>
                <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                  {formatNumber(data.users.active30d)}
                </span>
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                New signups, last 7 days
              </p>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.users.new7d)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Last 30 days
                </span>
                <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                  {formatNumber(data.users.new30d)}
                </span>
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Lessons completed
              </p>
              <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.learning.lessonsCompleted)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-solid border-[#eef0f3] pt-3 text-[13px] dark:border-border">
                <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Completion rate
                </span>
                <span className="font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                  {data.learning.completionRatePct}% ·{" "}
                  {data.learning.learnersWithProgress} active
                </span>
              </div>
            </div>
          </div>

          {/* 30-day Signups Bar Chart */}
          <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                  Signups, last 30 days
                </h2>
                <p className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                  Peak: {peak} signup{peak === 1 ? "" : "s"}
                </p>
              </div>
              <span className="text-[14px] font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(totalSignups30d)} total
              </span>
            </div>

            <ul
              className="mt-6 flex h-36 items-end gap-1.5"
              aria-label="Daily signups for the last 30 days"
            >
              {data.signupsByDay.map((day, index) => {
                const isLast = index === data.signupsByDay.length - 1;
                const height =
                  day.count === 0 ? 6 : Math.max(12, (day.count / peak) * 100);
                const summary = `${day.date}: ${day.count} signup${day.count === 1 ? "" : "s"}`;
                return (
                  <li
                    key={day.date}
                    tabIndex={0}
                    aria-label={summary}
                    title={summary}
                    className="group flex h-full flex-1 flex-col items-center justify-end focus-visible:outline-none"
                  >
                    <span className="sr-only">{summary}</span>
                    <div
                      className={cn(
                        "w-full rounded-t-[6px] transition-opacity group-hover:opacity-85",
                        day.count === 0
                          ? "bg-[#e5e7eb] dark:bg-border"
                          : isLast
                            ? "bg-[#2b6b00] dark:bg-emerald-400"
                            : "bg-[#58cc02] dark:bg-emerald-500",
                      )}
                      style={{ height: `${height}%` }}
                    />
                  </li>
                );
              })}
            </ul>

            <div className="mt-2.5 flex justify-between text-[12px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              <span>{formatDate(data.signupsByDay[0]?.date ?? null)}</span>
              <span>
                {formatDate(
                  data.signupsByDay[data.signupsByDay.length - 1]?.date ?? null,
                )}
              </span>
            </div>
          </div>

          {/* Secondary Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Certifications issued
              </p>
              <p className="mt-2 text-[26px] font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.learning.certifications)}
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                All time
              </p>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Badges awarded
              </p>
              <p className="mt-2 text-[26px] font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.learning.badgesAwarded)}
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                All time
              </p>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
              <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
                Curriculum
              </p>
              <p className="mt-2 text-[26px] font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                {formatNumber(data.learning.lessonsTotal)} lessons
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                {formatNumber(data.learning.modulesTotal)} modules
              </p>
            </div>
          </div>

          {/* Completion by module & Recent completions */}
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
              <h2 className="text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                Completion by module
              </h2>
              <div className="mt-4 space-y-4">
                {data.modules.length === 0 ? (
                  <p className="py-6 text-center text-[13px] font-semibold text-[#6b7280]">
                    No modules available.
                  </p>
                ) : (
                  data.modules.map((mod) => (
                    <div key={mod.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-[14px]">
                        <span className="truncate font-extrabold text-[#1f2430] dark:text-foreground">
                          {mod.title}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-[#4b5263] dark:text-muted-foreground">
                          {formatNumber(mod.completed)} · {mod.completionRatePct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
                        <div
                          className="h-full rounded-full bg-[#58cc02]"
                          style={{
                            width: `${Math.min(100, Math.max(mod.completed > 0 ? 3 : 0, mod.completionRatePct))}%`,
                          }}
                        />
                      </div>
                      <p className="text-[12px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                        {mod.lessons} lesson{mod.lessons === 1 ? "" : "s"} ·{" "}
                        {mod.slug}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
              <h2 className="text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                Recent completions
              </h2>
              <div className="mt-4 divide-y divide-[#eef0f3] dark:divide-border">
                {data.recentActivity.length === 0 ? (
                  <p className="py-6 text-center text-[13px] font-semibold text-[#6b7280]">
                    No lesson completions recorded yet.
                  </p>
                ) : (
                  data.recentActivity.map((item, index) => (
                    <div
                      key={`${item.lessonTitle}-${item.completedAt}-${index}`}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="min-w-0 truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                        {item.lessonTitle}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="hidden max-w-[140px] truncate text-[12.5px] font-semibold text-[#6b7280] sm:inline dark:text-muted-foreground">
                          {item.userEmail ?? "unknown"}
                        </span>
                        <span className="rounded-[8px] bg-[#eefbe3] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
                          {formatRelative(item.completedAt)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
