import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Loader2, RefreshCw, Search } from "lucide-react";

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
          ? `Admin role granted to ${row.email ?? "User"}. It applies on their next sign-in.`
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
    <div className="space-y-5 font-['Nunito',system-ui,sans-serif]">
      <PageHeading
        title="Users"
        description="Accounts, roles, and learning activity across the course."
        actions={
          <button
            type="button"
            onClick={() => void load({ force: true })}
            disabled={loading}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:opacity-60 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </button>
        }
      />

      {feedback ? (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-[12px] border border-solid px-4 py-3 text-[13.5px] font-bold",
            feedback.type === "ok"
              ? "border-[#58cc02] bg-[#eefbe3] text-[#173a00] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200"
              : "border-[#fecdca] bg-[#fef3f2] text-[#b42318]",
          )}
        >
          {feedback.type === "ok" ? (
            <Check className="size-4 shrink-0 text-[#2b6b00] dark:text-emerald-300" />
          ) : null}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-[12px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[13px] font-bold text-[#b42318]"
        >
          {error}
        </div>
      ) : null}

      <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
              Registered accounts
            </h2>
            <p className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              {data
                ? `${formatNumber(data.total)} account${data.total === 1 ? "" : "s"} · ${data.admins} admin${data.admins === 1 ? "" : "s"}`
                : "Loading accounts…"}
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="flex h-10 items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 focus-within:border-[#58cc02] focus-within:bg-white dark:border-border dark:bg-muted">
              <Search className="size-4 shrink-0 text-[#6b7280]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search email or name"
                className="w-full min-w-0 bg-transparent text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] sm:w-52 dark:text-foreground"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#58cc02] px-4 text-[14px] font-extrabold text-[#173a00] transition-colors hover:bg-[#61d800]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-5">
          {loading && !data ? (
            <div className="space-y-2 py-2" aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading users…</span>
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-[10px] px-3 py-2"
                >
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-2.5 w-1/5" />
                  </div>
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="hidden h-3 w-16 sm:block" />
                  <Skeleton className="h-8 w-20 rounded-[10px]" />
                </div>
              ))}
            </div>
          ) : data && data.users.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-[#e5e7eb] px-3 py-8 text-center text-[14px] font-semibold text-[#6b7280] dark:border-border dark:text-muted-foreground">
              No accounts matched &ldquo;{appliedSearch}&rdquo;.
            </p>
          ) : data ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left">
                <thead className="border-b border-solid border-[#eef0f3] text-[12px] font-extrabold text-[#6b7280] dark:border-border dark:text-muted-foreground">
                  <tr>
                    <th className="py-2.5 pr-4">User</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">Lessons</th>
                    <th className="px-3 py-2.5">Joined</th>
                    <th className="px-3 py-2.5">Last sign-in</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f3] dark:divide-border">
                  {data.users.map((row) => {
                    const isSelf = row.id === currentUser?.id;
                    const busy = actionId === row.id;

                    return (
                      <tr key={row.id} className="align-middle">
                        <td className="py-3.5 pr-4">
                          <p className="text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                            {row.email ?? "—"}
                          </p>
                          <p className="text-[12.5px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                            {row.fullName ?? "No profile name"}
                            {isSelf ? " · you" : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                "rounded-[8px] px-2.5 py-0.5 text-[11.5px] font-extrabold",
                                row.isAdmin
                                  ? "bg-[#f1eaff] text-[#5b2bb5] dark:bg-purple-500/20 dark:text-purple-200"
                                  : "bg-[#f3f4f6] text-[#4b5263] dark:bg-muted dark:text-muted-foreground",
                              )}
                            >
                              {row.isAdmin ? "Admin" : "Learner"}
                            </span>
                            <span
                              className={cn(
                                "rounded-[8px] px-2.5 py-0.5 text-[11.5px] font-extrabold",
                                row.confirmed
                                  ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                                  : "bg-[#fff4d6] text-[#8a5a00] dark:bg-amber-500/20 dark:text-amber-200",
                              )}
                            >
                              {row.confirmed ? "Confirmed" : "Pending"}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-[14px] font-extrabold tabular-nums text-[#1f2430] dark:text-foreground">
                          {formatNumber(row.lessonsCompleted)}
                        </td>
                        <td className="px-3 py-3.5 text-[13.5px] font-semibold text-[#4b5263] dark:text-muted-foreground">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="px-3 py-3.5 text-[13.5px] font-semibold text-[#4b5263] dark:text-muted-foreground">
                          {formatRelative(row.lastSignInAt)}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          {confirmRevokeId === row.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void toggleAdmin(row)}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#dc2626] px-3.5 text-[13px] font-extrabold text-white hover:bg-[#b91c1c] disabled:opacity-60"
                              >
                                {busy ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : null}
                                Confirm revoke
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmRevokeId(null)}
                                className="inline-flex h-9 cursor-pointer items-center rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-3 text-[13px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : isSelf && row.isAdmin ? (
                            <div className="inline-flex items-center gap-2.5">
                              <span className="inline-flex h-9 items-center rounded-[10px] bg-[#f3f4f6] px-3.5 text-[13px] font-extrabold text-[#9ca3af] dark:bg-muted">
                                Revoke admin
                              </span>
                              <span className="text-[12px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                                Your own account
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void toggleAdmin(row)}
                              className={cn(
                                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-extrabold transition-colors disabled:opacity-60",
                                row.isAdmin
                                  ? "border border-solid border-[#e5e7eb] bg-white text-[#4b5263] hover:border-[#dc2626] hover:text-[#dc2626] dark:border-border dark:bg-card dark:text-foreground"
                                  : "border border-solid border-[#58cc02] bg-white text-[#2b6b00] hover:bg-[#eefbe3] dark:border-emerald-500/40 dark:bg-card dark:text-emerald-300",
                              )}
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : null}
                              {row.isAdmin ? "Revoke admin" : "Make admin"}
                            </button>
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
            <div className="mt-4 flex items-center justify-between border-t border-solid border-[#eef0f3] pt-4 text-[13px] font-semibold text-[#6b7280] dark:border-border dark:text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={data.page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-9 cursor-pointer items-center rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-3.5 text-[13px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] disabled:opacity-40 dark:border-border dark:bg-card dark:text-foreground"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.page >= data.totalPages || loading}
                  onClick={() =>
                    setPage((p) => Math.min(data.totalPages, p + 1))
                  }
                  className="inline-flex h-9 cursor-pointer items-center rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-3.5 text-[13px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] disabled:opacity-40 dark:border-border dark:bg-card dark:text-foreground"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <p className="text-[12.5px] font-semibold text-[#6b7280] dark:text-muted-foreground">
        Granting admin updates the role in Supabase{" "}
        <code className="rounded bg-[#e5e7eb]/70 px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2430] dark:bg-muted dark:text-foreground">
          app_metadata
        </code>
        . It applies on the user&apos;s next sign-in or token refresh.
      </p>
    </div>
  );
}
