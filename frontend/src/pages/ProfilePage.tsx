"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Award as AwardIcon,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Clock,
  Edit,
  Flame,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  ServerCog,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
} from "lucide-react";

import {
  getCurriculum,
  getMyProfile,
  getUserProgress,
  getUserChallengeProgress,
  getUserCertifications,
  getBadges,
  getUserBadges,
  updateMyProfile,
  type MyProfile,
} from "@/lib/api-service";
import { getInitials, useAuth } from "@/lib/auth-context";
import { formatDate, formatRelative } from "@/lib/format";
import type {
  BadgeRecord,
  CertificationRecord,
  ModuleWithLessons,
  ProgressRecord,
  UserBadgeRecord,
  UserChallengeProgressRecord,
} from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  {
    to: "/admin",
    label: "Dashboard",
    description: "API, database, and live sessions",
    icon: LayoutDashboard,
  },
  {
    to: "/admin/users",
    label: "User management",
    description: "Accounts, roles, and activity",
    icon: Users,
  },
  {
    to: "/admin/analytics",
    label: "Analytics",
    description: "Signups, usage, and progress",
    icon: BarChart3,
  },
  {
    to: "/admin/system",
    label: "System",
    description: "Health checks, logs, and builds",
    icon: ServerCog,
  },
];

const ADMIN_PERMISSIONS = [
  "Grant or revoke administrator access",
  "Review learner progress and signup analytics",
  "Monitor API health, database tables, and request logs",
];

function calculateLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

function xpForNextLevel(xp: number): number {
  return calculateLevel(xp) * 100 - xp;
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 pb-2 last:border-0 last:pb-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "min-w-0 break-words text-right font-medium",
          mono && "font-mono text-[11px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function ProfilePage() {
  const { user, profile, accessToken, isAdmin, refreshProfile } = useAuth();

  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<
    UserChallengeProgressRecord[]
  >([]);
  const [certifications, setCertifications] = useState<CertificationRecord[]>(
    [],
  );
  const [badges, setBadges] = useState<BadgeRecord[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadgeRecord[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const loadData = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const account = await getMyProfile(accessToken).catch(() => null);
      if (account) {
        setMyProfile(account);
        setEditName(account.fullName ?? "");
        setEditAvatar(account.avatarUrl ?? "");
      }

      // Admins do not have a learner profile, so skip curriculum/progress
      // requests entirely and keep the console experience separate.
      if (!isAdmin) {
        const [
          curriculumRes,
          progressRes,
          challengeRes,
          certsRes,
          badgesRes,
          userBadgesRes,
        ] = await Promise.all([
          getCurriculum(),
          getUserProgress(accessToken),
          getUserChallengeProgress(accessToken),
          getUserCertifications(accessToken),
          getBadges(),
          getUserBadges(accessToken),
        ]);

        setModules(curriculumRes.modules);
        setProgress(progressRes);
        setChallengeProgress(challengeRes);
        setCertifications(certsRes);
        setBadges(badgesRes);
        setUserBadges(userBadgesRes);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const displayName =
    myProfile?.fullName?.trim() || profile.fullName || "OS Learner";
  const avatarUrl = myProfile?.avatarUrl ?? profile.avatarUrl;
  const memberSince = myProfile?.createdAt ?? user?.created_at ?? null;

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  const lastSignIn = user?.last_sign_in_at ?? null;
  const verified = Boolean(user?.email_confirmed_at);
  const provider =
    typeof user?.app_metadata?.provider === "string"
      ? user.app_metadata.provider
      : "email";

  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedLessons = modules.reduce(
    (sum, module) =>
      sum + module.lessons.filter((lesson) => completedIds.has(lesson.id)).length,
    0,
  );
  const totalLessons = modules.reduce(
    (sum, module) => sum + module.lessons.length,
    0,
  );
  const completedChallenges = challengeProgress.filter(
    (item) => item.completed,
  ).length;
  const totalXp = completedLessons * 10 + completedChallenges * 15;
  const level = calculateLevel(totalXp);
  const streak = (() => {
    const days = new Set(
      progress
        .filter((row) => row.completed && row.completed_at)
        .map((row) =>
          new Date(row.completed_at as string).toISOString().slice(0, 10),
        ),
    );
    if (days.size === 0) return 0;
    const cursor = new Date();
    cursor.setUTCHours(0, 0, 0, 0);
    if (!days.has(cursor.toISOString().slice(0, 10))) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    let value = 0;
    while (days.has(cursor.toISOString().slice(0, 10))) {
      value += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return value;
  })();

  const earnedBadgeIds = new Set(userBadges.map((item) => item.badge_id));
  const earnedBadges = badges.filter((badge) => earnedBadgeIds.has(badge.id));
  const unearnedBadges = badges.filter(
    (badge) => !earnedBadgeIds.has(badge.id),
  );
  const moduleProgress = modules.map((module) => {
    const done = module.lessons.filter((lesson) =>
      completedIds.has(lesson.id),
    ).length;
    const percent = module.lessons.length
      ? Math.round((done / module.lessons.length) * 100)
      : 0;
    return { ...module, done, percent };
  });

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;

    setSaving(true);
    setError(null);
    setSavedAt(null);

    try {
      const updated = await updateMyProfile(accessToken, {
        fullName: editName.trim() || null,
        avatarUrl: editAvatar.trim() || null,
      });
      setMyProfile(updated);
      setEditName(updated.fullName ?? "");
      setEditAvatar(updated.avatarUrl ?? "");
      setEditMode(false);
      setSavedAt(new Date().toISOString());
      await refreshProfile();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading your profile…
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div
      className={cn(
        isAdmin
          ? "animate-os-fade-up"
          : "mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12",
      )}
    >
      <div className="animate-os-fade-up overflow-hidden rounded-2xl border border-border/60 bg-card">
        <div className="h-24 bg-gradient-to-r from-sky-500/15 via-primary/10 to-emerald-500/15" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-card bg-primary font-mono text-2xl font-bold text-primary-foreground shadow-lg">
                {avatarUrl && !avatarFailed ? (
                  <img
                    src={avatarUrl}
                    alt={`${displayName} avatar`}
                    onError={() => setAvatarFailed(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  getInitials(displayName)
                )}
              </div>
              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                    {displayName}
                  </h1>
                  <Badge
                    variant="secondary"
                    className="gap-1 text-[10px] uppercase tracking-wide"
                  >
                    {isAdmin ? (
                      <ShieldCheck className="size-3" />
                    ) : (
                      <Sparkles className="size-3" />
                    )}
                    {isAdmin ? "Administrator" : "Learner"}
                  </Badge>
                  {verified ? (
                    <Badge variant="outline" className="gap-1 text-[10px]">
                      <BadgeCheck className="size-3 text-emerald-500" />
                      verified
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {user.email ?? "No email on file"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Member since {formatDate(memberSince)}
                  {lastSignIn
                    ? ` · last sign-in ${formatRelative(lastSignIn)}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 pb-1">
              {!isAdmin ? (
                <Link to="/learn">
                  <Button variant="outline" size="sm">
                    Continue learning
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              ) : null}
              <Button
                variant={editMode ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  setEditMode((value) => !value);
                  setEditName(myProfile?.fullName ?? profile.fullName ?? "");
                  setEditAvatar(myProfile?.avatarUrl ?? "");
                }}
              >
                <Edit className="size-3.5" />
                {editMode ? "Close editor" : "Edit profile"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {savedAt ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          Profile saved {formatRelative(savedAt)}.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      {editMode ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Edit profile</CardTitle>
            <CardDescription>
              Your name appears on the dashboard and in the admin console.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input
                  id="fullName"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  placeholder="Your name"
                  maxLength={80}
                  disabled={saving}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="avatarUrl">Avatar URL</Label>
                <Input
                  id="avatarUrl"
                  value={editAvatar}
                  onChange={(event) => setEditAvatar(event.target.value)}
                  placeholder="https://…"
                  disabled={saving}
                />
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    "Save changes"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditMode(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {isAdmin ? (
        <AdminProfile
          memberSince={memberSince}
          lastSignIn={lastSignIn}
          verified={verified}
          provider={provider}
          userId={user.id}
        />
      ) : (
        <LearnerProfile
          modules={modules}
          moduleProgress={moduleProgress}
          completedLessons={completedLessons}
          totalLessons={totalLessons}
          completedChallenges={completedChallenges}
          certifications={certifications}
          earnedBadges={earnedBadges}
          unearnedBadges={unearnedBadges}
          completedIds={completedIds}
          totalXp={totalXp}
          level={level}
          streak={streak}
          memberSince={memberSince}
          lastSignIn={lastSignIn}
          verified={verified}
          provider={provider}
          email={user.email ?? null}
        />
      )}
    </div>
  );
}

function AdminProfile({
  memberSince,
  lastSignIn,
  verified,
  provider,
  userId,
}: {
  memberSince: string | null;
  lastSignIn: string | null;
  verified: boolean;
  provider: string;
  userId: string;
}) {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-emerald-500" />
              Administrator access
            </CardTitle>
            <CardDescription>
              This account runs the operations console. Learner lessons,
              challenges, XP, and badges are deliberately not shown here.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-xl border border-border/60 p-3 transition-colors hover:border-border hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground group-hover:text-foreground">
                      <Icon className="size-4" />
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-2 text-xs font-semibold">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.description}
                  </p>
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserIcon className="size-4" />
              Account & security
            </CardTitle>
            <CardDescription>
              Identity details reported by Supabase auth.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3 text-xs">
              <DetailRow
                label="Role"
                value={
                  <Badge variant="secondary" className="text-[10px]">
                    Administrator
                  </Badge>
                }
              />
              <DetailRow
                label="Authentication"
                value={<span className="capitalize">{provider}</span>}
              />
              <DetailRow
                label="Status"
                value={verified ? "Email verified" : "Verification pending"}
              />
              <DetailRow label="Member since" value={formatDate(memberSince)} />
              <DetailRow label="Last sign-in" value={formatRelative(lastSignIn)} />
              <DetailRow label="User ID" value={userId} mono />
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Admin permissions</CardTitle>
          <CardDescription>
            Actions available from this account in the admin console.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          {ADMIN_PERMISSIONS.map((permission) => (
            <div
              key={permission}
              className="flex items-start gap-2 rounded-lg border border-border/60 px-3 py-2 text-xs"
            >
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
              <span>{permission}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function LearnerProfile({
  modules,
  moduleProgress,
  completedLessons,
  totalLessons,
  completedChallenges,
  certifications,
  earnedBadges,
  unearnedBadges,
  completedIds,
  totalXp,
  level,
  streak,
  memberSince,
  lastSignIn,
  verified,
  provider,
  email,
}: {
  modules: ModuleWithLessons[];
  moduleProgress: (ModuleWithLessons & {
    done: number;
    percent: number;
  })[];
  completedLessons: number;
  totalLessons: number;
  completedChallenges: number;
  certifications: CertificationRecord[];
  earnedBadges: BadgeRecord[];
  unearnedBadges: BadgeRecord[];
  completedIds: Set<string>;
  totalXp: number;
  level: number;
  streak: number;
  memberSince: string | null;
  lastSignIn: string | null;
  verified: boolean;
  provider: string;
  email: string | null;
}) {
  const stats = [
    {
      label: "Lessons completed",
      value: String(completedLessons),
      hint: `of ${totalLessons} total`,
      icon: GraduationCap,
    },
    {
      label: "Challenges",
      value: String(completedChallenges),
      hint: "interactive challenges",
      icon: AwardIcon,
    },
    {
      label: "Current streak",
      value: String(streak),
      hint: streak === 1 ? "day in a row" : "days in a row",
      icon: Flame,
    },
    {
      label: "Certifications",
      value: String(certifications.length),
      hint: "earned certificates",
      icon: Award,
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Level {level}</h2>
              <p className="text-xs text-muted-foreground">{totalXp} total XP</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-muted-foreground">
                XP to next level
              </p>
              <p className="text-sm font-semibold">
                {xpForNextLevel(totalXp)}
              </p>
            </div>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-1000"
              style={{
                width: `${Math.min(((totalXp % 100) / 100) * 100, 100)}%`,
              }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs">
                  {stat.label}
                </CardDescription>
                <Icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Skill progress</CardTitle>
            <CardDescription>
              Your progress through each operating systems module.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {moduleProgress.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border/70 px-3 py-8 text-center text-xs text-muted-foreground">
                No curriculum modules are available yet.
              </p>
            ) : (
              moduleProgress.map((module) => (
                <div key={module.id}>
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium">
                      {module.title}
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {module.percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-1000"
                      style={{ width: `${module.percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {module.done} of {module.lessons.length} lessons
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserIcon className="size-4" />
              Account details
            </CardTitle>
            <CardDescription>Your learner account information.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3 text-xs">
              <DetailRow label="Email" value={email ?? "—"} />
              <DetailRow
                label="Role"
                value={
                  <Badge variant="outline" className="text-[10px]">
                    Learner
                  </Badge>
                }
              />
              <DetailRow
                label="Authentication"
                value={<span className="capitalize">{provider}</span>}
              />
              <DetailRow
                label="Status"
                value={verified ? "Email verified" : "Verification pending"}
              />
              <DetailRow label="Member since" value={formatDate(memberSince)} />
              <DetailRow label="Last sign-in" value={formatRelative(lastSignIn)} />
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Completed lessons</CardTitle>
            <CardDescription>
              Lessons you have finished across the curriculum.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">
            {completedLessons} / {totalLessons}
          </Badge>
        </CardHeader>
        <CardContent>
          {completedLessons === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Clock className="mx-auto size-8 opacity-50" />
              <p className="mt-2 text-sm">No lessons completed yet</p>
              <p className="text-xs">Start learning to track your progress.</p>
              <Link to="/learn" className="mt-3 inline-block">
                <Button size="sm" variant="outline">
                  Browse curriculum
                  <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.flatMap((module) =>
                module.lessons
                  .filter((lesson) => completedIds.has(lesson.id))
                  .map((lesson) => (
                    <div
                      key={lesson.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {lesson.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {module.title}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {lesson.duration}
                      </span>
                    </div>
                  )),
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Certifications</CardTitle>
              <CardDescription>
                Certificates earned for completed modules.
              </CardDescription>
            </div>
            <Link
              to="/learn"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Earn more →
            </Link>
          </CardHeader>
          <CardContent>
            {certifications.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground">
                <AwardIcon className="mx-auto size-8 opacity-50" />
                <p className="mt-2 text-sm">No certifications yet</p>
                <p className="text-xs">Complete modules to earn certificates.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex items-center gap-3 rounded-lg border border-border/60 bg-background p-3"
                  >
                    <div className="flex size-8 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
                      {cert.certificate_code.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        Module {cert.module_id.slice(0, 8)}
                      </p>
                      <p className="truncate font-mono text-[10px] text-muted-foreground">
                        {cert.certificate_code}
                      </p>
                    </div>
                    <AwardIcon className="size-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Badges</CardTitle>
            <CardDescription>
              Achievements unlocked as you learn.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {earnedBadges.length > 0 ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Earned ({earnedBadges.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {earnedBadges.map((badge) => (
                    <div
                      key={badge.id}
                      className="flex flex-col items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3"
                    >
                      <span className="text-2xl">{badge.icon}</span>
                      <p className="text-center text-xs font-medium leading-tight">
                        {badge.name}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No badges earned yet. Keep learning to unlock them.
              </p>
            )}

            {unearnedBadges.length > 0 ? (
              <>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Locked ({unearnedBadges.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {unearnedBadges.map((badge) => (
                    <div
                      key={badge.id}
                      className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 p-3 opacity-60"
                    >
                      <span className="text-2xl opacity-50">{badge.icon}</span>
                      <p className="text-center text-xs font-medium leading-tight text-muted-foreground">
                        {badge.name}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
