import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  TrendingUp,
} from "lucide-react";

import {
  AdminPageSkeleton,
  PageHeading,
  StatusDot,
} from "@/src/components/admin/AdminUi";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  readAdminCache,
  readAdminCacheAt,
} from "@/lib/admin-cache";
import {
  getAdminEmails,
  sendAdminEmail,
  sendAdminProgressEmail,
  sendAdminWelcomeEmail,
  testAdminEmail,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import type { AdminEmailsData, AdminEmailUserRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMAILS_CACHE_KEY = ADMIN_CACHE_KEYS.emails;

type EmailFilter =
  | "all"
  | "welcome_sent"
  | "welcome_pending"
  | "progress_sent"
  | "progress_pending";
type ComposeMode =
  | "single"
  | "all_learners"
  | "pending_welcome"
  | "pending_progress"
  | "all_progress";

export function AdminEmailsPage() {
  const { accessToken, user } = useAuth();
  const [data, setData] = useState<AdminEmailsData | null>(() =>
    readAdminCache<AdminEmailsData>(EMAILS_CACHE_KEY),
  );
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminEmailsData>(EMAILS_CACHE_KEY) === null,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(() =>
    readAdminCacheAt(EMAILS_CACHE_KEY),
  );

  // SMTP Test state
  const [testTo, setTestTo] = useState(user?.email ?? "");
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Composer state
  const [mode, setMode] = useState<ComposeMode>("single");
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Table filter & per-user action state
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<EmailFilter>("all");
  const [welcomingUserId, setWelcomingUserId] = useState<string | null>(null);
  const [progressUserId, setProgressUserId] = useState<string | null>(null);

  const hasDataRef = useRef(data !== null);
  hasDataRef.current = data !== null;
  const composerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (
      options: { manual?: boolean; force?: boolean; isCancelled?: () => boolean } = {},
    ) => {
      if (!accessToken) return;
      if (options.manual) setRefreshing(true);
      else if (!hasDataRef.current) setLoading(true);
      setError(null);

      try {
        const res = await fetchAdminCached(
          EMAILS_CACHE_KEY,
          () => getAdminEmails(accessToken),
          { maxAgeMs: options.force || options.manual ? 0 : undefined },
        );
        if (options.isCancelled?.()) return;
        setData(res);
        setLastUpdated(new Date());
      } catch (err) {
        if (options.isCancelled?.()) return;
        setError(
          err instanceof Error ? err.message : "Failed to load email data.",
        );
      } finally {
        if (!options.isCancelled?.()) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [accessToken],
  );

  useEffect(() => {
    let cancelled = false;
    void load({ isCancelled: () => cancelled });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.users.filter((row) => {
      if (filter === "welcome_sent" && !row.welcomeEmailSentAt) return false;
      if (filter === "welcome_pending" && row.welcomeEmailSentAt) return false;
      if (filter === "progress_sent" && !row.progressEmailSentAt) return false;
      if (
        filter === "progress_pending" &&
        (row.isAdmin ||
          row.progressEmailSentAt ||
          (row.completedLessons === 0 && row.completedChallenges === 0))
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (row.email ?? "").toLowerCase().includes(q) ||
        (row.fullName ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, search, filter]);

  async function handleTestSmtp() {
    if (!accessToken || testing) return;
    setTesting(true);
    setTestFeedback(null);
    try {
      const res = await testAdminEmail(
        accessToken,
        testTo.trim() || undefined,
      );
      setTestFeedback({ ok: true, message: res.message });
    } catch (err) {
      setTestFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Email test failed.",
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken || sending) return;
    setSending(true);
    setSendFeedback(null);

    try {
      const isTemplateMode =
        mode === "pending_welcome" ||
        mode === "pending_progress" ||
        mode === "all_progress";

      const effectiveSubject = isTemplateMode
        ? subject.trim() || "OS.learn Update"
        : subject.trim();
      const effectiveMessage = isTemplateMode
        ? message.trim() || "OS.learn learning update"
        : message.trim();

      const res = await sendAdminEmail(accessToken, {
        mode,
        to: mode === "single" ? recipient.trim() : undefined,
        subject: effectiveSubject,
        message: effectiveMessage,
      });

      const summaryMsg =
        res.failed > 0
          ? `Sent ${res.sent} email(s), ${res.failed} failed.${res.errors[0] ? ` (${res.errors[0]})` : ""}`
          : `Successfully sent ${res.sent} email(s).`;

      setSendFeedback({ ok: res.failed === 0, message: summaryMsg });
      if (res.sent > 0 && !isTemplateMode) {
        setSubject("");
        setMessage("");
      }
      if (isTemplateMode && res.sent > 0) {
        void load({ force: true });
      }
    } catch (err) {
      setSendFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Failed to send email(s).",
      });
    } finally {
      setSending(false);
    }
  }

  async function handleSendWelcome(row: AdminEmailUserRow) {
    if (!accessToken || welcomingUserId) return;
    setWelcomingUserId(row.id);
    setSendFeedback(null);
    try {
      const res = await sendAdminWelcomeEmail(accessToken, row.id);
      setSendFeedback({
        ok: true,
        message: `Welcome email sent to ${res.to}.`,
      });
      await load({ force: true });
    } catch (err) {
      setSendFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Failed to send welcome email.",
      });
    } finally {
      setWelcomingUserId(null);
    }
  }

  async function handleSendProgress(row: AdminEmailUserRow) {
    if (!accessToken || progressUserId) return;
    setProgressUserId(row.id);
    setSendFeedback(null);
    try {
      const res = await sendAdminProgressEmail(accessToken, row.id);
      setSendFeedback({
        ok: true,
        message: `Progress email sent to ${res.to}.`,
      });
      await load({ force: true });
    } catch (err) {
      setSendFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Failed to send progress email.",
      });
    } finally {
      setProgressUserId(null);
    }
  }

  function handleQuickCompose(row: AdminEmailUserRow) {
    if (!row.email) return;
    setMode("single");
    setRecipient(row.email);
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading && !data) {
    return <AdminPageSkeleton />;
  }

  const smtp = data?.smtp;
  const summary = data?.summary;

  return (
    <div className="space-y-5 font-['Nunito',system-ui,sans-serif]">
      <PageHeading
        title="Email Center"
        description="Inspect email delivery health, send custom or broadcast emails, and manage learner onboarding emails."
        actions={
          <>
            {lastUpdated ? (
              <span className="hidden text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground sm:inline">
                Updated {formatRelative(lastUpdated.toISOString())}
              </span>
            ) : null}
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void load({ manual: true })}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:opacity-60 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
              />
              Refresh
            </button>
          </>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[12px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[13px] font-bold text-[#b42318]"
        >
          <CircleAlert className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
          <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
            Total accounts
          </p>
          <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
            {formatNumber(summary?.totalUsers ?? 0)}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
            All registered users
          </p>
        </div>
        <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
          <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
            Welcome emails sent
          </p>
          <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
            {formatNumber(summary?.welcomeSentCount ?? 0)}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
            Delivered onboarding messages
          </p>
        </div>
        <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
          <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
            Welcome pending
          </p>
          <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
            {formatNumber(summary?.welcomePendingCount ?? 0)}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
            Awaiting welcome email
          </p>
        </div>
        <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card">
          <p className="text-[13.5px] font-bold text-[#6b7280] dark:text-muted-foreground">
            Progress emails sent
          </p>
          <p className="mt-2 text-[28px] font-extrabold leading-[34px] tabular-nums text-[#1f2430] dark:text-foreground">
            {formatNumber(summary?.progressSentCount ?? 0)}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
            {formatNumber(summary?.progressPendingCount ?? 0)} active pending
          </p>
        </div>
      </div>

      {/* SMTP Config + Composer */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* SMTP Status & Verification */}
        <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 lg:col-span-5 dark:border-border dark:bg-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
                Email Configuration
              </h2>
              <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                Live mail transport settings from the backend environment.
              </p>
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[11.5px] font-extrabold",
                smtp?.configured
                  ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-[#fff4d6] text-[#8a5a00] dark:bg-amber-500/20 dark:text-amber-200",
              )}
            >
              <StatusDot tone={smtp?.configured ? "ok" : "warn"} />
              {smtp?.configured ? "Configured" : "Not configured"}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-[12px] border border-solid border-[#eef0f3] bg-[#f6f7f9] p-4 dark:border-border dark:bg-muted/40">
              <div>
                <dt className="text-[12px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Host
                </dt>
                <dd className="mt-0.5 truncate font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2430] dark:text-foreground">
                  {smtp?.host ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Port
                </dt>
                <dd className="mt-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2430] dark:text-foreground">
                  {smtp?.port ?? "—"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[12px] font-bold text-[#6b7280] dark:text-muted-foreground">
                  Sender
                </dt>
                <dd className="mt-0.5 truncate font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2430] dark:text-foreground">
                  {smtp?.fromEmail
                    ? `${smtp.fromName} <${smtp.fromEmail}>`
                    : "Not set"}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <label
                htmlFor="smtp-test-to"
                className="block text-[13px] font-bold text-[#1f2430] dark:text-foreground"
              >
                Send test email
              </label>
              <div className="flex gap-2">
                <input
                  id="smtp-test-to"
                  type="email"
                  placeholder="admin@example.com"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] focus:border-[#58cc02] focus:bg-white dark:border-border dark:bg-muted dark:text-foreground"
                />
                <button
                  type="button"
                  disabled={testing || !smtp?.configured}
                  onClick={() => void handleTestSmtp()}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#58cc02] px-4 text-[13.5px] font-extrabold text-[#173a00] transition-colors hover:bg-[#61d800] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {testing ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                  {testing ? "Testing…" : "Test"}
                </button>
              </div>
              {testFeedback ? (
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-[13px] font-bold",
                    testFeedback.ok
                      ? "text-[#2b6b00] dark:text-emerald-400"
                      : "text-[#b42318] dark:text-destructive",
                  )}
                >
                  {testFeedback.ok ? (
                    <CheckCircle2 className="size-3.5 shrink-0" />
                  ) : (
                    <CircleAlert className="size-3.5 shrink-0" />
                  )}
                  <span>{testFeedback.message}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Compose / Broadcast */}
        <div
          ref={composerRef}
          className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 lg:col-span-7 dark:border-border dark:bg-card"
        >
          <div>
            <h2 className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
              Compose &amp; Broadcast
            </h2>
            <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              Send a direct email, broadcast an announcement to all learners, or
              trigger pending welcome emails.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleSendEmail(e)}
            className="mt-5 space-y-4"
          >
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "single", label: "Single recipient" },
                  { id: "all_learners", label: "All learners" },
                  { id: "pending_welcome", label: "Pending welcomes" },
                  { id: "pending_progress", label: "Pending progress" },
                  { id: "all_progress", label: "Progress report (all)" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMode(item.id);
                    setSendFeedback(null);
                  }}
                  className={cn(
                    "cursor-pointer rounded-[10px] px-3.5 py-1.5 text-[12.5px] font-extrabold transition-colors",
                    mode === item.id
                      ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "border border-solid border-[#e5e7eb] bg-white text-[#4b5263] hover:bg-[#f6f7f9] hover:text-[#1f2430] dark:border-border dark:bg-card dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {mode === "single" ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="email-to"
                  className="block text-[13px] font-bold text-[#1f2430] dark:text-foreground"
                >
                  Recipient email
                </label>
                <input
                  id="email-to"
                  type="email"
                  required
                  placeholder="learner@example.com"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] focus:border-[#58cc02] focus:bg-white dark:border-border dark:bg-muted dark:text-foreground"
                />
              </div>
            ) : null}

            {mode === "pending_welcome" ||
            mode === "pending_progress" ||
            mode === "all_progress" ? (
              <div className="rounded-[12px] border border-solid border-[#eef0f3] bg-[#f6f7f9] p-4 text-[13.5px] font-semibold text-[#4b5263] dark:border-border dark:bg-muted/40 dark:text-muted-foreground">
                {mode === "pending_welcome" ? (
                  <>
                    Sends the standard OS.learn onboarding welcome email to all{" "}
                    <strong className="font-extrabold text-[#1f2430] dark:text-foreground">
                      {summary?.welcomePendingCount ?? 0}
                    </strong>{" "}
                    pending account(s) and marks them as delivered.
                  </>
                ) : mode === "pending_progress" ? (
                  <>
                    Sends a personalized progress update email (lessons, challenges,
                    and XP) to{" "}
                    <strong className="font-extrabold text-[#1f2430] dark:text-foreground">
                      {summary?.progressPendingCount ?? 0}
                    </strong>{" "}
                    active learner(s) whose progress email is still pending.
                  </>
                ) : (
                  <>
                    Sends a live progress summary email (completed lessons,
                    challenges solved, and total XP) to all non-admin learners and
                    updates their progress email timestamp.
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="email-subject"
                    className="block text-[13px] font-bold text-[#1f2430] dark:text-foreground"
                  >
                    Subject
                  </label>
                  <input
                    id="email-subject"
                    required
                    maxLength={200}
                    placeholder="New module unlocked on OS.learn"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] focus:border-[#58cc02] focus:bg-white dark:border-border dark:bg-muted dark:text-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="email-message"
                    className="block text-[13px] font-bold text-[#1f2430] dark:text-foreground"
                  >
                    Message
                  </label>
                  <textarea
                    id="email-message"
                    required
                    rows={4}
                    maxLength={10000}
                    placeholder="Write your message here..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 py-2.5 text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] focus:border-[#58cc02] focus:bg-white dark:border-border dark:bg-muted dark:text-foreground"
                  />
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={sending || !smtp?.configured}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] bg-[#58cc02] px-4 text-[14px] font-extrabold text-[#173a00] transition-colors hover:bg-[#61d800] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                {sending
                  ? "Sending…"
                  : mode === "pending_welcome"
                    ? "Send Pending Welcomes"
                    : mode === "pending_progress"
                      ? "Send Pending Progress"
                      : mode === "all_progress"
                        ? "Send Progress Reports"
                        : mode === "all_learners"
                          ? "Broadcast to Learners"
                          : "Send Email"}
              </button>

              {sendFeedback ? (
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-[13px] font-bold",
                    sendFeedback.ok
                      ? "text-[#2b6b00] dark:text-emerald-400"
                      : "text-[#b42318] dark:text-destructive",
                  )}
                >
                  {sendFeedback.ok ? (
                    <CheckCircle2 className="size-3.5 shrink-0" />
                  ) : (
                    <CircleAlert className="size-3.5 shrink-0" />
                  )}
                  <span>{sendFeedback.message}</span>
                </p>
              ) : null}
            </div>
          </form>
        </div>
      </div>

      {/* User Email Delivery Table */}
      <div className="rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold text-[#1f2430] dark:text-foreground">
              User Email Status
            </h2>
            <p className="text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              View onboarding email delivery and resend or compose directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-10 items-center gap-2 rounded-[10px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 focus-within:border-[#58cc02] focus-within:bg-white dark:border-border dark:bg-muted">
              <Search className="size-4 shrink-0 text-[#6b7280]" />
              <input
                type="search"
                placeholder="Search user or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-44 min-w-0 bg-transparent text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] sm:w-52 dark:text-foreground"
              />
            </div>
            {(
              [
                { id: "all", label: "All" },
                { id: "welcome_sent", label: "Welcome Sent" },
                { id: "welcome_pending", label: "Welcome Pending" },
                { id: "progress_sent", label: "Progress Sent" },
                { id: "progress_pending", label: "Progress Pending" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "cursor-pointer rounded-[10px] px-3 py-1.5 text-[12.5px] font-extrabold transition-colors",
                  filter === tab.id
                    ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-[#f3f4f6] text-[#4b5263] hover:text-[#1f2430] dark:bg-muted dark:text-muted-foreground dark:hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-solid border-[#eef0f3] text-[12px] font-extrabold text-[#6b7280] dark:border-border dark:text-muted-foreground">
                <th className="py-2.5 pr-4">User</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Welcome Email</th>
                <th className="px-4 py-2.5">Progress Email</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-border">
              {filteredUsers.map((row) => {
                const isBusy = welcomingUserId === row.id;
                const isProgressBusy = progressUserId === row.id;
                const hasActivity =
                  row.completedLessons > 0 || row.completedChallenges > 0;
                return (
                  <tr key={row.id} className="align-middle hover:bg-[#f6f7f9]/60 dark:hover:bg-muted/30">
                    <td className="py-3.5 pr-4">
                      <p className="text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                        {row.fullName || "Unnamed user"}
                      </p>
                      <p className="text-[12.5px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                        {row.email ?? "No email"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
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
                    </td>
                    <td className="px-4 py-3.5 text-[13px] font-bold">
                      {row.welcomeEmailSentAt ? (
                        <span
                          title={formatDateTime(row.welcomeEmailSentAt)}
                          className="inline-flex items-center gap-1 text-[#2b6b00] dark:text-emerald-400"
                        >
                          <CheckCircle2 className="size-3.5" />
                          Sent {formatRelative(row.welcomeEmailSentAt)}
                        </span>
                      ) : (
                        <span className="text-[#8a5a00] dark:text-amber-400">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-[13px] font-bold">
                        {row.progressEmailSentAt ? (
                          <span
                            title={formatDateTime(row.progressEmailSentAt)}
                            className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Sent {formatRelative(row.progressEmailSentAt)}
                          </span>
                        ) : hasActivity ? (
                          <span className="text-[#8a5a00] dark:text-amber-400">
                            Pending
                          </span>
                        ) : (
                          <span className="font-semibold text-[#6b7280] dark:text-muted-foreground">
                            Not started
                          </span>
                        )}
                        <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#6b7280] dark:text-muted-foreground">
                          {row.completedLessons}/{row.totalLessons} lessons &middot;{" "}
                          {row.totalXp} XP
                        </p>
                      </div>
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!row.email || !smtp?.configured || isBusy}
                          onClick={() => void handleSendWelcome(row)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-3 text-[12.5px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Mail className="size-3" />
                          )}
                          {row.welcomeEmailSentAt ? "Resend" : "Send Welcome"}
                        </button>
                        <button
                          type="button"
                          disabled={
                            !row.email || !smtp?.configured || isProgressBusy
                          }
                          onClick={() => void handleSendProgress(row)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] border border-solid border-[#e5e7eb] bg-white px-3 text-[12.5px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
                        >
                          {isProgressBusy ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <TrendingUp className="size-3" />
                          )}
                          {row.progressEmailSentAt
                            ? "Update Progress"
                            : "Send Progress"}
                        </button>
                        <button
                          type="button"
                          disabled={!row.email}
                          onClick={() => handleQuickCompose(row)}
                          className="inline-flex h-8 cursor-pointer items-center rounded-[10px] px-2.5 text-[12.5px] font-extrabold text-[#4b5263] transition-colors hover:bg-[#f6f7f9] hover:text-[#1f2430] disabled:cursor-not-allowed disabled:opacity-50 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
                        >
                          Compose
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-[14px] font-semibold text-[#6b7280] dark:text-muted-foreground"
                  >
                    No matching users found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
