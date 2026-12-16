import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldMinus,
  ShieldPlus,
  Users,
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
import { Input } from "@/components/ui/input";
import { PageHeading, Skeleton } from "@/src/components/admin/AdminUi";
import { formatDate, formatNumber, formatRelative } from "@/lib/format";
import {
  ADMIN_CACHE_KEYS,
  clearAdminCache,
  fetchAdminCached,
  readAdminCache,
} from "@/lib/admin-cache";
import { getAdminUsers, setAdminUserRole } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { AdminUserRow, AdminUsersResult } from "@/lib/types";
import { cn } from "@/lib/utils";

const USERS_PAGE_SIZE = 20;
const usersCacheKey = (search: string, page: number) =>
  ADMIN_CACHE_KEYS.users(search, page);

export function AdminUsersPage() {
  const { accessToken, user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminUsersResult | null>(() =>
    readAdminCache<AdminUsersResult>(usersCacheKey("", 1)),
  );
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminUsersResult>(usersCacheKey("", 1)) === null,
  );
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (options: { force?: boolean } = {}) => {
      if (!accessToken) return;
      const reqId = ++requestIdRef.current;
      const key = usersCacheKey(appliedSearch, page);
      setLoading(readAdminCache(key) === null);
      setError(null);
      try {
        const result = await fetchAdminCached(
          key,
          () =>
            getAdminUsers(accessToken, {
              search: appliedSearch,
              page,
              perPage: USERS_PAGE_SIZE,
            }),
          { maxAgeMs: options.force ? 0 : 15_000 },
        );
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setData(result);
      } catch (err) {
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Failed to load users.");
      } finally {
        if (mountedRef.current && reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [accessToken, appliedSearch, page],
  );

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  }

  async function toggleAdmin(row: AdminUserRow) {
    if (!accessToken) return;

    const makeAdmin = !row.isAdmin;
    if (!makeAdmin && confirmRevokeId !== row.id) {
      setConfirmRevokeId(row.id);
      return;
    }

    setConfirmRevokeId(null);
    setActionId(row.id);
    setFeedback(null);
    try {
      await setAdminUserRole(accessToken, row.id, makeAdmin ? "admin" : "user");
      clearAdminCache(ADMIN_CACHE_KEYS.overview);
      clearAdminCache(ADMIN_CACHE_KEYS.analytics);
      clearAdminCache("admin:users:");
      setFeedback({
        type: "ok",
        text: makeAdmin
          ? `${row.email ?? "User"} is now an admin.`
          : `${row.email ?? "User"} is no longer an admin.`,
      });
      await load({ force: true });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update role.",
      });
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Users"
        description="Accounts, roles, and learning activity across the course."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load({ force: true })}
            disabled={loading}
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {feedback ? (
        <div
          role="status"
          className={cn(
            "rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4" />
                Registered accounts
              </CardTitle>
              <CardDescription>
                {data
                  ? `${formatNumber(data.total)} account${data.total === 1 ? "" : "s"} · ${data.admins} admin${data.admins === 1 ? "" : "s"}`
                  : "Loading accounts…"}
              </CardDescription>
            </div>
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search email or name"
                  className="h-9 w-full pl-8 sm:w-56"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary">
                Search
              </Button>
            </form>
          </div>
        </CardHeader>

        <CardContent>
          {loading && !data ? (
            <div
              className="space-y-2 py-2"
              aria-busy="true"
              aria-live="polite"
            >
              <span className="sr-only">Loading users…</span>
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-lg px-3 py-2"
                >
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-2.5 w-1/5" />
                  </div>
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="hidden h-3 w-16 sm:block" />
                  <Skeleton className="hidden h-3 w-20 md:block" />
                  <Skeleton className="h-7 w-16 rounded-md" />
                </div>
              ))}
            </div>
          ) : data && data.users.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/70 px-3 py-8 text-center text-xs text-muted-foreground">
              No accounts matched “{appliedSearch}”.
            </p>
          ) : data ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-border/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">User</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 font-medium">Lessons</th>
                    <th className="px-3 py-2 font-medium">Challenges</th>
                    <th className="px-3 py-2 font-medium">Joined</th>
                    <th className="px-3 py-2 font-medium">Last sign-in</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.users.map((row) => {
                    const isSelf = row.id === currentUser?.id;
                    const busy = actionId === row.id;

                    return (
                      <tr key={row.id} className="align-middle">
                        <td className="px-3 py-3">
                          <p className="font-medium">{row.email ?? "—"}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {row.fullName ?? "No profile name"}
                            {isSelf ? " · you" : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {row.isAdmin ? (
                              <Badge
                                variant="secondary"
                                className="gap-1 text-[10px]"
                              >
                                <ShieldCheck className="size-3" />
                                admin
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">
                                learner
                              </Badge>
                            )}
                            <Badge
                              variant={row.confirmed ? "outline" : "destructive"}
                              className="text-[10px]"
                            >
                              {row.confirmed ? "confirmed" : "pending"}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-3 py-3 tabular-nums">
                          {formatNumber(row.lessonsCompleted)}
                        </td>
                        <td className="px-3 py-3 tabular-nums">
                          {formatNumber(row.challengesCompleted)}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {formatRelative(row.lastSignInAt)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {confirmRevokeId === row.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                onClick={() => void toggleAdmin(row)}
                              >
                                {busy ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : null}
                                Confirm revoke
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={busy}
                                onClick={() => setConfirmRevokeId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant={row.isAdmin ? "outline" : "secondary"}
                              disabled={busy || (isSelf && row.isAdmin)}
                              title={
                                isSelf && row.isAdmin
                                  ? "You cannot remove your own admin role"
                                  : row.isAdmin
                                    ? "Remove admin access"
                                    : "Grant admin access"
                              }
                              onClick={() => void toggleAdmin(row)}
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : row.isAdmin ? (
                                <ShieldMinus className="size-3.5" />
                              ) : (
                                <ShieldPlus className="size-3.5" />
                              )}
                              {row.isAdmin ? "Revoke admin" : "Make admin"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {data && data.totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={data.page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={data.page >= data.totalPages || loading}
                  onClick={() =>
                    setPage((p) => Math.min(data.totalPages, p + 1))
                  }
                >
                  Next
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Granting admin updates the user's Supabase{" "}
        <code className="rounded bg-muted px-1">app_metadata.role</code>. The
        change applies on their next sign-in or token refresh. You cannot remove
        your own admin role.
      </p>
    </div>
  );
}
