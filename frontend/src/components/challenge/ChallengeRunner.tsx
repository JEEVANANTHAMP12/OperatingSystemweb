"use client";

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Terminal,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  getChallenge,
  getChallengesByLesson,
  getUserChallengeProgress,
  submitChallengeAttempt,
  type ChallengeAttemptResponse,
} from "@/lib/api-service";
import type { ChallengeRecord, UserChallengeProgressRecord } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ChallengeRunner() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { accessToken } = useAuth();

  const [challenge, setChallenge] = useState<ChallengeRecord | null>(null);
  const [userProgress, setUserProgress] = useState<
    UserChallengeProgressRecord[]
  >([]);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ChallengeAttemptResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const challengeParam = slug || "";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setResult(null);
    setSubmitError(null);

    async function load() {
      try {
        let nextChallenge: ChallengeRecord | null = null;
        if (
          challengeParam.startsWith("chal-") ||
          UUID_RE.test(challengeParam)
        ) {
          nextChallenge = await getChallenge(challengeParam);
        } else {
          const byLesson = await getChallengesByLesson(challengeParam);
          nextChallenge = byLesson[0] ?? null;
          if (!nextChallenge) {
            nextChallenge = await getChallenge(challengeParam);
          }
        }

        const progressRes = accessToken
          ? await getUserChallengeProgress(accessToken)
          : [];
        if (!active) return;
        setChallenge(nextChallenge);
        setAnswer(nextChallenge.starter_code ?? "");
        setUserProgress(progressRes);
        startedAtRef.current = Date.now();
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load challenge.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [challengeParam, accessToken]);

  const progressForChallenge = userProgress.find(
    (p) => p.challenge_id === challenge?.id,
  );
  const challengeCompleted = Boolean(progressForChallenge?.completed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    if (!accessToken) {
      navigate(
        `/login?callbackUrl=${encodeURIComponent(`/challenge/${challengeParam}`)}`,
      );
      return;
    }

    setSubmitting(true);
    setResult(null);
    setSubmitError(null);

    const timeSpent = Math.max(
      0,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );

    try {
      const res = await submitChallengeAttempt(
        accessToken,
        challenge.id,
        answer,
        timeSpent,
      );
      setResult(res);

      setUserProgress((current) => {
        const existing = current.find((p) => p.challenge_id === challenge.id);
        const nowIso = new Date().toISOString();
        const updatedRecord = {
          id: existing?.id ?? `local-${challenge.id}`,
          user_id: existing?.user_id ?? "",
          challenge_id: challenge.id,
          completed: res.completed,
          attempts: res.attempts ?? (existing?.attempts ?? 0) + 1,
          time_spent: (existing?.time_spent ?? 0) + timeSpent,
          completed_at: res.completed
            ? existing?.completed_at ?? nowIso
            : null,
          created_at: existing?.created_at ?? nowIso,
          updated_at: nowIso,
        };
        return [
          ...current.filter((p) => p.challenge_id !== challenge.id),
          updatedRecord,
        ];
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit challenge attempt.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin" />
        <span className="ml-2 text-muted-foreground">Loading challenge...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 text-center">
        <AlertCircle className="mx-auto size-8 text-destructive" />
        <h2 className="mt-2 text-lg font-semibold">Error loading challenge</h2>
        <p className="mt-1 text-muted-foreground">{error}</p>
        <Button onClick={() => navigate("/learn")} variant="outline" className="mt-4">
          Back to lessons
        </Button>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 text-center">
        <AlertCircle className="mx-auto size-8 text-destructive" />
        <h2 className="mt-2 text-lg font-semibold">Challenge not found</h2>
        <p className="mt-1 text-muted-foreground">
          The challenge you&apos;re looking for doesn&apos;t exist.
        </p>
        <Button onClick={() => navigate("/learn")} variant="outline" className="mt-4">
          Back to lessons
        </Button>
      </div>
    );
  }

  const isCompleted = challengeCompleted || Boolean(result?.completed);
  const backToLessonHref = challenge.lesson_slug
    ? `/learn/${challenge.lesson_slug}`
    : "/learn";

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="text-xl sm:text-2xl">
                  {challenge.title}
                </CardTitle>
                <CardDescription>{challenge.description}</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs">
                  {challenge.type.charAt(0).toUpperCase() +
                    challenge.type.slice(1)}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {challenge.xp_points} XP
                </Badge>
                {isCompleted && (
                  <Badge
                    variant="default"
                    className="border-emerald-500/30 bg-emerald-500/5 text-xs text-emerald-600 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="mr-1 size-3.5" />
                    Completed
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="max-w-none overflow-x-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-4 font-mono text-sm text-foreground">
              {challenge.instructions}
            </div>
          </CardContent>
        </Card>

        {isCompleted ? (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <CheckCircle2 className="size-6 shrink-0 text-emerald-500" />
              <div>
                <h3 className="font-semibold text-foreground">
                  Challenge Completed!
                </h3>
                <p className="text-sm text-muted-foreground">
                  You earned {result?.xpEarned || challenge.xp_points} XP. You can still test or review solutions below.
                  {result?.newlyAwardedBadges &&
                  result.newlyAwardedBadges.some((b) => b.isNew)
                    ? ` Badges unlocked: ${result.newlyAwardedBadges
                        .filter((b) => b.isNew)
                        .map((b) => b.badge.name)
                        .join(", ")}.`
                    : ""}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Your Answer</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="relative">
                    {challenge.type === "terminal" ? (
                      <label className="block rounded-lg border border-gray-700 bg-[#1e1e1e] p-4 font-mono text-sm text-gray-300">
                        <span className="mb-2 block text-[#569cd6]">$</span>
                        <input
                          aria-label="Your terminal answer"
                          className="w-full bg-transparent text-[#d4d4d4] outline-none placeholder:text-gray-500 focus-visible:ring-2 focus-visible:ring-primary"
                          value={answer}
                          onChange={(e) => setAnswer(e.target.value)}
                          placeholder="Enter your answer"
                          disabled={submitting}
                        />
                      </label>
                    ) : (
                      <>
                        <label htmlFor="challenge-answer" className="sr-only">
                          Your answer
                        </label>
                        <textarea
                          id="challenge-answer"
                          className="h-64 w-full resize-none rounded-lg border border-gray-700 bg-[#1e1e1e] p-4 font-mono text-sm text-gray-300 outline-none focus:border-transparent focus:ring-2 focus:ring-primary"
                          value={answer}
                          onChange={(e) => setAnswer(e.target.value)}
                          placeholder={
                            challenge.starter_code || "Write your answer here..."
                          }
                          disabled={submitting}
                        />
                      </>
                    )}
                      {challenge.starter_code && challenge.type === "code" && (
                        <p className="mt-2 text-xs text-gray-500">
                          Starter value provided above. Adjust it to complete
                          the challenge.
                        </p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={submitting || !answer.trim()}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Submitting...
                        </>
                      ) : accessToken ? (
                        "Submit Answer"
                      ) : (
                        "Sign in to submit"
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Challenge Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Terminal className="size-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Type</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        {challenge.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Award className="size-4 text-amber-500" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        XP Reward
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {challenge.xp_points} XP
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="size-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Attempts
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {progressForChallenge?.attempts ?? 0}
                      </p>
                    </div>
                  </div>
                  {result && (
                    <div
                      className={cn(
                        "flex items-center rounded-lg p-3 text-sm",
                        result.correct
                          ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "border border-destructive/20 bg-destructive/10 text-destructive",
                      )}
                    >
                      {result.correct ? (
                        <>
                          <Check className="mr-2 size-4 shrink-0" />
                          {result.message}
                        </>
                      ) : (
                        <>
                          <X className="mr-2 size-4 shrink-0" />
                          {result.message}
                        </>
                      )}
                    </div>
                  )}
                  {submitError && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                      {submitError}
                    </div>
                  )}
                  <Button
                    onClick={() => setAnswer("")}
                    variant="outline"
                    className="w-full"
                  >
                    <RefreshCw className="mr-2 size-4" /> Clear Answer
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

        <div className="mt-8 flex justify-end">
          <Link
            to={backToLessonHref}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back to lesson
          </Link>
        </div>
      </div>
    </div>
  );
}
