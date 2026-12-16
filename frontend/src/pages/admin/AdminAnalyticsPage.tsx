import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Award,
  BookOpenCheck,
  BarChart3,
  BadgeCheck,
  RefreshCw,
  TrendingUp,
  UserCheck,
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

  return (
    <div className="space-y-6">
      <PageHeading
        title="Analytics"
        description="Signups, engagement, and learning progress across the course."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load(true)}
            disabled={loading}
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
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

      {loading && !data ? (
        <AdminPageSkeleton />
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <UserCheck className="size-3.5" />
                  Total users
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {formatNumber(data.users.total)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Confirmed"
                  value={formatNumber(data.users.confirmed)}
                  hint={`${data.users.admins} admin${data.users.admins === 1 ? "" : "s"}`}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Activity className="size-3.5" />
                  Active users
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {formatNumber(data.users.active7d)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    last 7d
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Last 30 days"
                  value={formatNumber(data.users.active30d)}
                  hint="signed in at least once"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <TrendingUp className="size-3.5" />
                  New signups
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {formatNumber(data.users.new7d)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    last 7d
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Last 30 days"
                  value={formatNumber(data.users.new30d)}
                  hint="new accounts"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <BookOpenCheck className="size-3.5" />
                  Lessons completed
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {formatNumber(data.learning.lessonsCompleted)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Completion rate"
                  value={`${data.learning.completionRatePct}%`}
                  hint={`${data.learning.learnersWithProgress} learners active`}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="size-4" />
                Signups · last 30 days
              </CardTitle>
              <CardDescription>
                New Supabase accounts per day. Peak: {peak}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex h-32 items-end gap-1" aria-label="Daily signups for the last 30 days">
                {data.signupsByDay.map((day) => {
                  const height =
                    day.count === 0 ? 3 : Math.max(6, (day.count / peak) * 100);
                  const summary = `${day.date}: ${day.count} signup${day.count === 1 ? "" : "s"}`;
                  return (
                    <li
                      key={day.date}
                      tabIndex={0}
                      aria-label={summary}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title={summary}
                    >
                      <span className="sr-only">{summary}</span>
                      <div
                        className={cn(
                          "w-full rounded-sm transition-colors",
                          day.count === 0
                            ? "bg-border"
                            : "bg-primary/70 group-hover:bg-primary group-focus-visible:bg-primary",
                        )}
                        style={{ height: `${height}%` }}
                      />
                    </li>
                  );
                })}
              </ul>
              <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                <span>{formatDate(data.signupsByDay[0]?.date ?? null)}</span>
                <span>
                  {formatDate(
                    data.signupsByDay[data.signupsByDay.length - 1]?.date ??
                      null,
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Challenges</CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(data.learning.challengesCompleted)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    completed
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Attempts"
                  value={formatNumber(data.learning.challengesAttempted)}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Award className="size-3.5" />
                  Certifications
                </CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(data.learning.certifications)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric label="Issued" value="all time" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <BadgeCheck className="size-3.5" />
                  Badges
                </CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(data.learning.badgesAwarded)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric label="Awarded" value="all time" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Curriculum</CardDescription>
                <CardTitle className="text-xl tabular-nums">
                  {formatNumber(data.learning.lessonsTotal)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    lessons
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Metric
                  label="Modules"
                  value={formatNumber(data.learning.modulesTotal)}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Completion by module</CardTitle>
                <CardDescription>
                  Completed lessons across all registered accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.modules.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
                    No modules available.
                  </p>
                ) : (
                  data.modules.map((mod) => (
                    <div key={mod.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium">
                          {mod.title}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {formatNumber(mod.completed)} ·{" "}
                          {mod.completionRatePct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.min(100, Math.max(mod.completed > 0 ? 3 : 0, mod.completionRatePct))}%`,
                          }}
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {mod.lessons} lesson{mod.lessons === 1 ? "" : "s"} ·{" "}
                        {mod.slug}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent completions</CardTitle>
                <CardDescription>Latest lesson activity.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.recentActivity.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
                    No lesson completions recorded yet.
                  </p>
                ) : (
                  data.recentActivity.map((item, index) => (
                    <div
                      key={`${item.lessonTitle}-${item.completedAt}-${index}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {item.lessonTitle}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {item.userEmail ?? "unknown user"}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {formatRelative(item.completedAt)}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
