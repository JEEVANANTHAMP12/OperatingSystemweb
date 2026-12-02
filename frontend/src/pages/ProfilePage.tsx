"use client";

import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Cpu,
  Edit,
  Flame,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  Award as AwardIcon,
} from "lucide-react";

import {
  getCurriculum,
  getUserProgress,
  getUserChallengeProgress,
  getUserCertifications,
  getBadges,
  getUserBadges,
  updateMyProfile,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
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

function parseMinutes(duration: string): number {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) ? value : 0;
}

function calculateLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

function xpForNextLevel(xp: number): number {
  const currentLevel = calculateLevel(xp);
  return currentLevel * 100 - xp;
}

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, profile, accessToken } = useAuth();
  const navigate = useNavigate();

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
  const [editName, setEditName] = useState(profile.fullName ?? "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isOwnProfile = user?.id === username || (!username && !!user);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (accessToken) {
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
    } catch {
      // Silent error - data will show as empty
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedLessons = modules.reduce(
    (sum, m) => sum + m.lessons.filter((l) => completedIds.has(l.id)).length,
    0,
  );
  const totalLessons = modules.reduce(
    (sum, m) => sum + m.lessons.length,
    0,
  );
  const completedChallenges = challengeProgress.filter(
    (p) => p.completed,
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
    let streak = 0;
    while (days.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return streak;
  })();

  const earnedBadgeIds = new Set(userBadges.map((b) => b.badge_id));
  const earnedBadges = badges.filter((b) => earnedBadgeIds.has(b.id));
  const unearnedBadges = badges.filter((b) => !earnedBadgeIds.has(b.id));

  // Module skill progress
  const moduleProgress = modules.map((module) => {
    const done = module.lessons.filter((l) => completedIds.has(l.id)).length;
    const percent = module.lessons.length
      ? Math.round((done / module.lessons.length) * 100)
      : 0;
    return { ...module, done, percent };
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    try {
      await updateMyProfile(accessToken, {
        fullName: editName || null,
        avatarUrl: null,
      });
      setEditMode(false);
    } catch {
      // Silent
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row gap-8 items-start mb-8">
        <div className="flex-shrink-0">
          <div
            className={cn(
              "flex items-center justify-center w-24 h-24 rounded-full bg-primary text-primary-foreground font-mono text-3xl font-bold shadow-lg",
              isOwnProfile ? "cursor-pointer group" : "",
            )}
            onClick={() => isOwnProfile && setEditMode(true)}
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt="Profile"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              profile.fullName?.charAt(0) ?? "U"
            )}
          </div>
          {isOwnProfile && editMode && (
            <div className="mt-2 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditMode(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
        <div className="flex-1">
          {isOwnProfile && editMode ? (
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Your name"
                  disabled={saving}
                />
              </div>
              <Button type="submit" disabled={saving} className="w-auto">
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </form>
          ) : (
            <>
              <div className="flex items-center gap-4 mb-2">
                <h1 className="text-3xl font-bold tracking-tight">
                  {profile.fullName ?? "Learner"}
                </h1>
                <span className="text-xs font-medium text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                  Member since 2026
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {user?.email ?? "No email"}
              </p>
              {isOwnProfile && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditName(profile.fullName ?? "");
                    setEditMode(true);
                  }}
                >
                  <Edit className="mr-2 size-4" />
                  Edit profile
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* XP & Level */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold">Level {level}</h2>
            <p className="text-xs text-muted-foreground">
              {totalXp} total XP
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-muted-foreground">
              XP to next level
            </p>
            <p className="text-sm font-semibold">{xpForNextLevel(totalXp)}</p>
          </div>
        </div>
        <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-1000"
            style={{
              width: `${Math.min(
                ((totalXp % 100) / 100) * 100,
                100,
              )}%`,
            }}
          />
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card className="p-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs">Lessons Completed</CardDescription>
            <GraduationCap className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{completedLessons}</p>
            <p className="text-xs text-muted-foreground">
              of {totalLessons} total
            </p>
          </CardContent>
        </Card>

        <Card className="p-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs">Challenges</CardDescription>
            <AwardIcon className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{completedChallenges}</p>
            <p className="text-xs text-muted-foreground">
              interactive challenges
            </p>
          </CardContent>
        </Card>

        <Card className="p-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs">Current Streak</CardDescription>
            <Flame className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{streak}</p>
            <p className="text-xs text-muted-foreground">
              {streak === 1 ? "day" : "days"} in a row
            </p>
          </CardContent>
        </Card>

        <Card className="p-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs">Certifications</CardDescription>
            <Award className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{certifications.length}</p>
            <p className="text-xs text-muted-foreground">
              earned certificates
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Skill Progress by Module */}
      <Card>
        <CardHeader>
          <CardTitle>Skill Progress</CardTitle>
          <CardDescription>
            Your progress through each OS module
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {moduleProgress.map((module) => (
            <div key={module.id}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{module.title}</span>
                <span className="text-xs font-semibold">
                  {module.percent}%
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-1000"
                  style={{ width: `${module.percent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {module.done} of {module.lessons.length} lessons
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="mt-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Completed Lessons */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Completed Lessons</CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {completedLessons} / {totalLessons}
                </Badge>
              </CardHeader>
              <CardContent>
                {completedLessons === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    <Clock className="mx-auto size-8 opacity-50" />
                    <p className="mt-2">No lessons completed yet</p>
                    <p className="text-xs">Start learning to track your progress</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {modules.flatMap((module) =>
                      module.lessons
                        .filter((l) => completedIds.has(l.id))
                        .map((lesson) => (
                          <div
                            key={lesson.id}
                            className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background"
                          >
                            <div className="flex items-center gap-3">
                              <CheckCircle2 className="size-4 text-emerald-500" />
                              <div>
                                <p className="text-sm font-medium">
                                  {lesson.title}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Module {module.title}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {lesson.duration}
                            </span>
                          </div>
                        )),
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Certs + Badges */}
          <div className="lg:col-span-1 space-y-8">
            {/* Certifications */}
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Certifications</CardTitle>
                <Link to="/learn" className="text-xs text-muted-foreground hover:text-foreground">
                  Earn more →
                </Link>
              </CardHeader>
              <CardContent>
                {certifications.length === 0 ? (
                  <div className="py-6 text-center text-muted-foreground">
                    <AwardIcon className="mx-auto size-8 opacity-50" />
                    <p className="mt-2">No certifications yet</p>
                    <p className="text-xs">Complete modules to earn certs</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-background"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-mono text-xs font-bold">
                          {cert.certificate_code.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            Module {cert.module_id.slice(0, 8)}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-mono">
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

            {/* Badges */}
            <Card>
              <CardHeader>
                <CardTitle>Badges</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {earnedBadges.length > 0 ? (
                  <>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Earned ({earnedBadges.length})
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {earnedBadges.map((badge) => (
                        <div
                          key={badge.id}
                          className="flex flex-col items-center gap-2 p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5"
                        >
                          <span className="text-2xl">{badge.icon}</span>
                          <p className="text-xs font-medium text-foreground leading-tight">
                            {badge.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    No badges earned yet
                  </p>
                )}

                {unearnedBadges.length > 0 && (
                  <>
                    <p className="mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Locked ({unearnedBadges.length})
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {unearnedBadges.map((badge) => (
                        <div
                          key={badge.id}
                          className="flex flex-col items-center gap-2 p-3 rounded-lg border border-dashed border-gray-600/30 bg-gray-900/20 opacity-60"
                        >
                          <span className="text-2xl opacity-50">{badge.icon}</span>
                          <p className="text-xs font-medium text-muted-foreground leading-tight">
                            {badge.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
