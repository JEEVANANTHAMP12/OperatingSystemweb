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
import { Label } from "@/components/ui/label";
import {
  AdminPageSkeleton,
  Metric,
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
        message: err instanceof Error ? err.message : "SMTP test failed.",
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
    <div className="space-y-6">
      <PageHeading
        title="Email Center"
        description="Inspect SMTP delivery health, send custom or broadcast emails, and manage learner onboarding emails."
        actions={
          <div className="flex items-center gap-2">
            {lastUpdated ? (
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                Updated {formatRelative(lastUpdated.toISOString())}
              </span>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => void load({ manual: true })}
              className="h-10 rounded-[10px] border-[#e5e7eb] bg-white px-4 font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <CircleAlert className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
          <CardContent className="pt-5">
            <Metric
              label="Total Accounts"
              value={formatNumber(summary?.totalUsers ?? 0)}
              hint="All registered users"
            />
          </CardContent>
        </Card>
        <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
          <CardContent className="pt-5">
            <Metric
              label="Welcome Emails Sent"
              value={formatNumber(summary?.welcomeSentCount ?? 0)}
              hint="Delivered onboarding messages"
            />
          </CardContent>
        </Card>
        <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
          <CardContent className="pt-5">
            <Metric
              label="Welcome Pending"
              value={formatNumber(summary?.welcomePendingCount ?? 0)}
              hint="Awaiting welcome email"
            />
          </CardContent>
        </Card>
        <Card className="rounded-[16px] border-[#e5e7eb] bg-white shadow-none dark:border-border dark:bg-card">
          <CardContent className="pt-5">
            <Metric
              label="Progress Emails Sent"
              value={formatNumber(summary?.progressSentCount ?? 0)}
              hint={`${formatNumber(summary?.progressPendingCount ?? 0)} active pending`}
            />
          </CardContent>
        </Card>
      </div>

      {/* SMTP Config + Composer */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* SMTP Status & Verification */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">SMTP Configuration</CardTitle>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-secondary px-2.5 py-0.5 text-[11px] font-medium">
                <StatusDot tone={smtp?.configured ? "ok" : "warn"} />
                {smtp?.configured ? "Configured" : "Not configured"}
              </span>
            </div>
            <CardDescription>
              Live mail transport settings from the backend environment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-muted/30 p-3.5 text-xs">
              <div>
                <dt className="text-muted-foreground">Host</dt>
                <dd className="mt-0.5 truncate font-mono font-medium">
                  {smtp?.host ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Port</dt>
                <dd className="mt-0.5 font-mono font-medium">
                  {smtp?.port ?? "—"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Sender</dt>
                <dd className="mt-0.5 truncate font-mono font-medium">
                  {smtp?.fromEmail
                    ? `${smtp.fromName} <${smtp.fromEmail}>`
                    : "Not set"}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <Label htmlFor="smtp-test-to" className="text-xs">
                Send test email
              </Label>
              <div className="flex gap-2">
                <Input
                  id="smtp-test-to"
                  type="email"
                  placeholder="admin@example.com"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={testing || !smtp?.configured}
                  onClick={() => void handleTestSmtp()}
                  className="shrink-0"
                >
                  {testing ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                  {testing ? "Testing…" : "Test"}
                </Button>
              </div>
              {testFeedback ? (
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-xs",
                    testFeedback.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive",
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
          </CardContent>
        </Card>

        {/* Compose / Broadcast */}
        <Card ref={composerRef} className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Compose &amp; Broadcast</CardTitle>
            <CardDescription>
              Send a direct email, broadcast an announcement to all learners, or
              trigger pending welcome emails.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSendEmail(e)} className="space-y-4">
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
                      "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                      mode === item.id
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "border border-border bg-secondary/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {mode === "single" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="email-to" className="text-xs">
                    Recipient email
                  </Label>
                  <Input
                    id="email-to"
                    type="email"
                    required
                    placeholder="learner@example.com"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              ) : null}

              {mode === "pending_welcome" ||
              mode === "pending_progress" ||
              mode === "all_progress" ? (
                <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 text-xs text-muted-foreground">
                  {mode === "pending_welcome" ? (
                    <>
                      Sends the standard OS.learn onboarding welcome email to all{" "}
                      <strong className="text-foreground">
                        {summary?.welcomePendingCount ?? 0}
                      </strong>{" "}
                      pending account(s) and marks them as delivered.
                    </>
                  ) : mode === "pending_progress" ? (
                    <>
                      Sends a personalized progress update email (lessons, challenges,
                      and XP) to{" "}
                      <strong className="text-foreground">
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
                    <Label htmlFor="email-subject" className="text-xs">
                      Subject
                    </Label>
                    <Input
                      id="email-subject"
                      required
                      maxLength={200}
                      placeholder="New module unlocked on OS.learn"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email-message" className="text-xs">
                      Message
                    </Label>
                    <textarea
                      id="email-message"
                      required
                      rows={4}
                      maxLength={10000}
                      placeholder="Write your message here..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="submit"
                  size="sm"
                  disabled={sending || !smtp?.configured}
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
                </Button>

                {sendFeedback ? (
                  <p
                    className={cn(
                      "flex items-center gap-1.5 text-xs",
                      sendFeedback.ok
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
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
          </CardContent>
        </Card>
      </div>

      {/* User Email Delivery Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">User Email Status</CardTitle>
              <CardDescription>
                View onboarding email delivery and resend or compose directly.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search user or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-52 pl-8 text-xs"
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
                    "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filter === tab.id
                      ? "bg-foreground text-background"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium">User</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Welcome Email</th>
                  <th className="px-4 py-2.5 font-medium">Progress Email</th>
                  <th className="py-2.5 pl-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredUsers.map((row) => {
                  const isBusy = welcomingUserId === row.id;
                  const isProgressBusy = progressUserId === row.id;
                  const hasActivity =
                    row.completedLessons > 0 || row.completedChallenges > 0;
                  return (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">
                          {row.fullName || "Unnamed user"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {row.email ?? "No email"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={row.isAdmin ? "default" : "secondary"}
                          className="text-[10px]"
                        >
                          {row.isAdmin ? "Admin" : "Learner"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {row.welcomeEmailSentAt ? (
                          <span
                            title={formatDateTime(row.welcomeEmailSentAt)}
                            className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Sent {formatRelative(row.welcomeEmailSentAt)}
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          {row.progressEmailSentAt ? (
                            <span
                              title={formatDateTime(row.progressEmailSentAt)}
                              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"
                            >
                              <CheckCircle2 className="size-3.5" />
                              Sent {formatRelative(row.progressEmailSentAt)}
                            </span>
                          ) : hasActivity ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              Pending
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              Not started
                            </span>
                          )}
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            {row.completedLessons}/{row.totalLessons} lessons &middot;{" "}
                            {row.totalXp} XP
                          </p>
                        </div>
                      </td>
                      <td className="py-3 pl-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={!row.email || !smtp?.configured || isBusy}
                            onClick={() => void handleSendWelcome(row)}
                          >
                            {isBusy ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Mail className="size-3" />
                            )}
                            {row.welcomeEmailSentAt ? "Resend" : "Send Welcome"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={
                              !row.email || !smtp?.configured || isProgressBusy
                            }
                            onClick={() => void handleSendProgress(row)}
                          >
                            {isProgressBusy ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <TrendingUp className="size-3" />
                            )}
                            {row.progressEmailSentAt
                              ? "Update Progress"
                              : "Send Progress"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={!row.email}
                            onClick={() => handleQuickCompose(row)}
                          >
                            Compose
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      No matching users found.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
