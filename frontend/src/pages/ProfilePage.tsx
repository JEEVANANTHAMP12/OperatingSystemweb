"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Loader2,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";

import {
  createCertification,
  getBadges,
  getChallenges,
  getCurriculum,
  getDashboard,
  getMyProfile,
  getUserBadges,
  getUserCertifications,
  getUserChallengeProgress,
  getUserProgress,
  updateMyProfile,
  type MyProfile,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import { removeUserAvatar, uploadUserAvatar } from "@/lib/avatar-upload";
import { formatDate, formatRelative } from "@/lib/format";
import type {
  BadgeRecord,
  CertificationRecord,
  ChallengeRecord,
  DashboardModuleSummary,
  ModuleWithLessons,
  ProgressRecord,
  UserBadgeRecord,
  UserChallengeProgressRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  calculateLevel,
  calculateTotalXp,
  DEFAULT_CHALLENGE_XP,
} from "@/lib/xp";
import { AccountSettingsCard } from "@/src/components/profile/AccountSettingsCard";
import { CertificatesAndBadges } from "@/src/components/profile/CertificatesAndBadges";
import { CompletedLessonsCard } from "@/src/components/profile/CompletedLessonsCard";
import { DetailRow } from "@/src/components/profile/DetailRow";
import {
  EditProfileSheet,
  type PendingAvatarChange,
} from "@/src/components/profile/EditProfileSheet";
import {
  ADMIN_LINKS,
  ADMIN_PERMISSIONS,
} from "@/src/components/profile/profile-constants";
import {
  buildActivityHeatmap,
  computeStreakStats,
  findNextLesson,
  sortCompletedLessons,
} from "@/src/components/profile/profile-metrics";
import { ModuleProgressCard } from "@/src/components/profile/ModuleProgressCard";
import { ProfileHero } from "@/src/components/profile/ProfileHero";
import { ProfileStatsGrid } from "@/src/components/profile/ProfileStatsGrid";
import { StudyActivityHeatmap } from "@/src/components/profile/StudyActivityHeatmap";

type ProfileTab = "overview" | "achievements" | "history" | "account";

const TABS: Array<{ id: ProfileTab; label: string; icon: typeof LayoutGrid }> = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "achievements", label: "Achievements", icon: Award },
  { id: "history", label: "History", icon: Clock },
  { id: "account", label: "Account", icon: UserIcon },
];

export function ProfilePage() {
  const {
    user,
    profile,
    accessToken,
    isAdmin,
    loading: authLoading,
    signingOut,
    refreshProfile,
    signOut,
  } = useAuth();
  const { hash } = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [dbModules, setDbModules] = useState<DashboardModuleSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<
    UserChallengeProgressRecord[]
  >([]);
  const [certifications, setCertifications] = useState<CertificationRecord[]>([]);
  const [badges, setBadges] = useState<BadgeRecord[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadgeRecord[]>([]);
  const [claimingModuleSlug, setClaimingModuleSlug] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (hash === "#edit") {
      setEditName(myProfile?.fullName ?? profile.fullName ?? "");
      setEditError(null);
      setEditOpen(true);
    } else if (hash === "#certificates") {
      setActiveTab("achievements");
      window.setTimeout(() => {
        document
          .getElementById("certifications-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }, [hash, myProfile?.fullName, profile.fullName]);

  const loadData = useCallback(async () => {
    if (!accessToken) {
      if (mountedRef.current) setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let account: MyProfile | null = null;
      try {
        account = await getMyProfile(accessToken);
      } catch (accountError) {
        if (mountedRef.current) {
          setError(
            accountError instanceof Error
              ? accountError.message
              : "Failed to load your account details.",
          );
        }
      }
      if (!mountedRef.current) return;
      if (account) {
        setMyProfile(account);
        setEditName(account.fullName ?? "");
      }

      if (!isAdmin) {
        const [
          curriculumRes,
          progressRes,
          challengesRes,
          challengeRes,
          certsRes,
          badgesRes,
          userBadgesRes,
          dashboardRes,
        ] = await Promise.all([
          getCurriculum(),
          getUserProgress(accessToken),
          getChallenges(),
          getUserChallengeProgress(accessToken),
          getUserCertifications(accessToken),
          getBadges(),
          getUserBadges(accessToken),
          getDashboard(accessToken).catch(() => null),
        ]);
        if (!mountedRef.current) return;

        setModules(curriculumRes.modules);
        setDbModules(dashboardRes?.modules ?? []);
        setProgress(progressRes);
        setChallenges(challengesRes);
        setChallengeProgress(challengeRes);
        setCertifications(certsRes);
        setBadges(badgesRes);
        setUserBadges(userBadgesRes);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setError(
        err instanceof Error ? err.message : "Failed to load your profile.",
      );
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [accessToken, isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const completedIds = useMemo(
    () =>
      new Set(
        progress.filter((row) => row.completed).map((row) => row.lesson_id),
      ),
    [progress],
  );

  const completedChallenges = useMemo(
    () => challengeProgress.filter((item) => item.completed),
    [challengeProgress],
  );

  const activityTimestamps = useMemo(
    () => [
      ...progress
        .filter((row) => row.completed && row.completed_at)
        .map((row) => row.completed_at),
      ...completedChallenges
        .filter((row) => row.completed_at)
        .map((row) => row.completed_at),
    ],
    [completedChallenges, progress],
  );

  const streakStats = useMemo(
    () => computeStreakStats(activityTimestamps),
    [activityTimestamps],
  );

  const heatmapDays = useMemo(
    () => buildActivityHeatmap(activityTimestamps, 28),
    [activityTimestamps],
  );

  const nextLesson = useMemo(
    () => findNextLesson(modules, completedIds),
    [completedIds, modules],
  );

  const sortedCompletedLessons = useMemo(
    () => sortCompletedLessons(modules, progress),
    [modules, progress],
  );

  const displayName =
    myProfile?.fullName?.trim() || profile.fullName || "OS Learner";
  const avatarUrl = myProfile?.avatarUrl ?? profile.avatarUrl;
  const memberSince = myProfile?.createdAt ?? user?.created_at ?? null;
  const lastSignIn = user?.last_sign_in_at ?? null;
  const verified = Boolean(user?.email_confirmed_at);
  const provider =
    typeof user?.app_metadata?.provider === "string"
      ? user.app_metadata.provider
      : "email";

  const completedLessons = modules.reduce(
    (sum, mod) =>
      sum + mod.lessons.filter((lesson) => completedIds.has(lesson.id)).length,
    0,
  );
  const totalLessons = modules.reduce(
    (sum, mod) => sum + mod.lessons.length,
    0,
  );
  const challengeXpById = new Map(challenges.map((c) => [c.id, c.xp_points]));
  const challengeXp = completedChallenges.reduce(
    (sum, item) =>
      sum + (challengeXpById.get(item.challenge_id) ?? DEFAULT_CHALLENGE_XP),
    0,
  );
  const totalXp = calculateTotalXp(completedLessons, challengeXp);
  const level = calculateLevel(totalXp);

  const dbModuleById = new Map(dbModules.map((m) => [m.id, m]));
  const moduleTitleById = new Map<string, string>();
  for (const mod of modules) {
    moduleTitleById.set(mod.id, mod.title);
    moduleTitleById.set(mod.slug, mod.title);
  }
  for (const dbMod of dbModules) {
    moduleTitleById.set(dbMod.id, dbMod.title);
  }

  const certifiedSlugs = new Set(
    certifications
      .map((c) => dbModuleById.get(c.module_id)?.slug ?? c.module_id)
      .filter(Boolean),
  );
  const completedModulesCount = modules.filter(
    (m) =>
      m.lessons.length > 0 &&
      m.lessons.every((l) => completedIds.has(l.id)),
  ).length;
  const fallbackUnmappedCerts =
    dbModules.length === 0 && certifications.length >= completedModulesCount;

  const earnedBadgeIds = new Set(userBadges.map((item) => item.badge_id));
  const earnedBadges = badges.filter((badge) => earnedBadgeIds.has(badge.id));
  const unearnedBadges = badges.filter((badge) => !earnedBadgeIds.has(badge.id));

  const moduleProgress = modules.map((mod) => {
    const done = mod.lessons.filter((lesson) =>
      completedIds.has(lesson.id),
    ).length;
    const percent = mod.lessons.length
      ? Math.round((done / mod.lessons.length) * 100)
      : 0;
    return { ...mod, done, percent };
  });

  function openEditSheet() {
    setEditName(myProfile?.fullName ?? profile.fullName ?? "");
    setEditError(null);
    setEditOpen(true);
  }

  async function handleClaimCertificate(moduleSlug: string) {
    if (!accessToken) return;
    setClaimingModuleSlug(moduleSlug);
    setError(null);
    try {
      await createCertification(accessToken, moduleSlug);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to claim certificate.",
      );
    } finally {
      setClaimingModuleSlug(null);
    }
  }

  async function handleSaveProfile(pendingAvatar: PendingAvatarChange) {
    if (!accessToken || !user) return;

    const trimmedName = editName.trim();
    if (trimmedName && (trimmedName.length < 2 || trimmedName.length > 120)) {
      setEditError("Full name must be between 2 and 120 characters.");
      return;
    }

    setSaving(true);
    setEditError(null);
    setSavedAt(null);

    try {
      let nextAvatarUrl: string | null | undefined = undefined;
      if (pendingAvatar.kind === "upload") {
        nextAvatarUrl = await uploadUserAvatar(user.id, pendingAvatar.blob);
      } else if (pendingAvatar.kind === "remove") {
        await removeUserAvatar(user.id);
        nextAvatarUrl = null;
      }

      const updated = await updateMyProfile(accessToken, {
        fullName: trimmedName || null,
        ...(nextAvatarUrl !== undefined ? { avatarUrl: nextAvatarUrl } : {}),
      });
      setMyProfile(updated);
      setEditName(updated.fullName ?? "");
      setEditOpen(false);
      setSavedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      await refreshProfile();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center font-['Nunito',system-ui,sans-serif]">
        <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-[#58cc02]" />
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
        "font-['Nunito',system-ui,sans-serif]",
        isAdmin
          ? "animate-os-fade-up space-y-6"
          : "mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10",
      )}
    >
      <ProfileHero
        displayName={displayName}
        email={user.email ?? null}
        avatarUrl={avatarUrl}
        memberSince={memberSince}
        lastSignIn={lastSignIn}
        verified={verified}
        isAdmin={isAdmin}
        level={level}
        totalXp={totalXp}
        nextLesson={nextLesson}
        onEditClick={openEditSheet}
      />

      {savedAt ? (
        <div
          role="status"
          className="rounded-[14px] border-2 border-[#cdeeb0] bg-[#eefbe3] px-4 py-3 text-[13px] font-bold text-[#2b6b00] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
        >
          Profile saved at {savedAt}.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-2 border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[13px] font-bold text-[#b42318] dark:border-destructive/40 dark:bg-destructive/15 dark:text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex h-8 cursor-pointer items-center rounded-[10px] border-2 border-[#fecdca] bg-white px-3 text-[12px] font-extrabold text-[#b42318] hover:bg-[#fee4e2]"
          >
            Retry
          </button>
        </div>
      ) : null}

      {isAdmin ? (
        <AdminProfile
          memberSince={memberSince}
          lastSignIn={lastSignIn}
          verified={verified}
          provider={provider}
          userId={user.id}
          signingOut={signingOut}
          onSignOut={handleSignOut}
        />
      ) : (
        <>
          <ProfileStatsGrid
            completedLessons={completedLessons}
            totalLessons={totalLessons}
            completedChallenges={completedChallenges.length}
            currentStreak={streakStats.current}
            bestStreak={streakStats.best}
            totalXp={totalXp}
            level={level}
            certificationsCount={certifications.length}
          />

          {/* Section tabs */}
          <nav
            aria-label="Profile sections"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-[14px] border-2 px-4 text-[14px] font-extrabold transition-all duration-150",
                    active
                      ? "border-[#46a302] border-b-4 bg-[#eefbe3] text-[#2b6b00] dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-[#e5e7eb] border-b-4 bg-white text-muted-foreground hover:border-[#cdeeb0] hover:text-[#1f2430] dark:border-border dark:bg-card dark:hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {activeTab === "overview" ? (
            <div className="space-y-6">
              <StudyActivityHeatmap days={heatmapDays} streak={streakStats} />
              <ModuleProgressCard
                modules={moduleProgress}
                completedIds={completedIds}
              />
            </div>
          ) : null}

          {activeTab === "achievements" ? (
            <CertificatesAndBadges
              learnerName={displayName}
              certifications={certifications}
              moduleProgress={moduleProgress}
              moduleTitleById={moduleTitleById}
              certifiedSlugs={certifiedSlugs}
              fallbackUnmappedCerts={fallbackUnmappedCerts}
              claimingModuleSlug={claimingModuleSlug}
              onClaimCertificate={handleClaimCertificate}
              earnedBadges={earnedBadges}
              unearnedBadges={unearnedBadges}
            />
          ) : null}

          {activeTab === "history" ? (
            <CompletedLessonsCard
              entries={sortedCompletedLessons}
              totalLessons={totalLessons}
            />
          ) : null}

          {activeTab === "account" ? (
            <AccountSettingsCard
              email={user.email ?? null}
              provider={provider}
              verified={verified}
              memberSince={memberSince}
              lastSignIn={lastSignIn}
              signingOut={signingOut}
              onEditClick={openEditSheet}
              onSignOut={handleSignOut}
            />
          ) : null}
        </>
      )}

      <EditProfileSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        name={editName}
        currentAvatarUrl={avatarUrl}
        onNameChange={setEditName}
        saving={saving}
        error={editError}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
}

function AdminProfile({
  memberSince,
  lastSignIn,
  verified,
  provider,
  userId,
  signingOut,
  onSignOut,
}: {
  memberSince: string | null;
  lastSignIn: string | null;
  verified: boolean;
  provider: string;
  userId: string;
  signingOut: boolean;
  onSignOut: () => void | Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            <ShieldCheck className="size-4.5 text-[#58cc02]" />
            Administrator access
          </h2>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
            This account runs the operations console. Learner lessons,
            challenges, XP, and badges are not shown here.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-[16px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/60 p-3.5 transition-colors hover:border-[#cdeeb0] hover:bg-white dark:border-border dark:bg-secondary/35"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-8 place-items-center rounded-[10px] bg-white text-muted-foreground group-hover:text-[#58cc02] dark:bg-card">
                      <Icon className="size-4" />
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-2.5 text-[13px] font-extrabold text-[#1f2430] dark:text-foreground">
                    {item.label}
                  </p>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    {item.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            <UserIcon className="size-4.5 text-[#1cb0f6]" />
            Account &amp; security
          </h2>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
            Identity details reported by Supabase Auth.
          </p>
          <dl className="mt-5 space-y-3">
            <DetailRow
              label="Role"
              value={
                <span className="inline-flex rounded-full bg-[#eefbe3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2b6b00]">
                  Administrator
                </span>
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

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void onSignOut()}
            className="mt-5 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-2 border-[#fecdca] bg-[#fef3f2] text-[13px] font-extrabold text-[#b42318] transition-colors hover:bg-[#fee4e2] disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </section>
      </div>

      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
          Admin permissions
        </h2>
        <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
          Actions available from this account in the admin console.
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {ADMIN_PERMISSIONS.map((permission) => (
            <div
              key={permission}
              className="flex items-start gap-2 rounded-[12px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/55 px-3.5 py-2.5 text-[12px] font-bold dark:border-border dark:bg-secondary/35"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#58cc02]" />
              <span>{permission}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
