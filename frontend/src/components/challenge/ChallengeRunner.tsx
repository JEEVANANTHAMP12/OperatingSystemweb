"use client";

import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Terminal,
  Loader2,
  AlertCircle,
  Check,
  X,
  RefreshCw,
  Clock,
  Award,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  getChallenge,
  getChallengesByLesson,
  submitChallengeAttempt,
  getUserChallengeProgress,
} from "@/lib/api-service";
import type { ChallengeRecord, UserChallengeProgressRecord } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ChallengeRunner() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { accessToken } = useAuth();

  const [challenge, setChallenge] = useState<ChallengeRecord | null>(null);
  const [userProgress, setUserProgress] = useState<UserChallengeProgressRecord[]>([]);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    correct: boolean;
    completed: boolean;
    xpEarned: number;
    isNewCompletion: boolean;
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const challengeId = slug || "";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        let nextChallenge: ChallengeRecord | null = null;
        if (challengeId.startsWith("lesson-")) {
          // Route params use lesson-based ids (`lesson-<slug>`); resolve to a
          // concrete challenge through the lesson-scoped endpoint.
          const list = await getChallengesByLesson(challengeId);
          nextChallenge = list[0] ?? null;
        }
        if (!nextChallenge) {
          nextChallenge = await getChallenge(challengeId);
        }
        const progressRes = accessToken
          ? await getUserChallengeProgress(accessToken)
          : [];
        if (!active) return;
        setChallenge(nextChallenge);
        setAnswer(nextChallenge.starter_code ?? "");
        setUserProgress(progressRes);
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
  }, [challengeId, accessToken]);

  const challengeCompleted = userProgress.some(
    (p) => p.challenge_id === challenge?.id && p.completed,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !challenge) return;

    setSubmitting(true);
    setResult(null);
    setSubmitError(null);

    try {
      const res = await submitChallengeAttempt(
        accessToken,
        challenge.id,
        answer,
      );
      setResult(res);

      if (res.isNewCompletion) {
        // Award XP and check badges
        // Badge checking is handled by the backend when stats are submitted
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit challenge attempt.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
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
        <Button onClick={() => navigate("/learn")} variant="outline">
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
          The challenge you're looking for doesn't exist.
        </p>
        <Button onClick={() => navigate("/learn")} variant="outline">
          Back to lessons
        </Button>
      </div>
    );
  }

  const isCompleted = challengeCompleted || result?.completed;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-6">
        {/* Challenge Header */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <CardTitle className="text-xl sm:text-2xl">{challenge.title}</CardTitle>
                <CardDescription>{challenge.description}</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs">
                  {challenge.type.charAt(0).toUpperCase() + challenge.type.slice(1)}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {challenge.xp_points} XP
                </Badge>
                {isCompleted && (
                  <Badge variant="default" className="text-xs text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/5">
                    <CheckCircle2 className="mr-1 size-3.5" />
                    Completed
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="bg-muted/50 p-4 rounded-lg font-mono text-sm text-foreground max-w-none overflow-x-auto">
              {challenge.instructions}
            </div>
          </CardContent>
        </Card>

        {isCompleted ? (
          <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
            <CheckCircle2 className="size-6 text-emerald-500" />
            <div>
              <h3 className="font-semibold text-foreground">Challenge Completed!</h3>
              <p className="text-sm text-muted-foreground">
                You earned {result?.xpEarned ?? challenge.xp_points} XP.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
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
                            className="w-full bg-transparent text-[#d4d4d4] outline-none placeholder:text-gray-500 focus-visible:ring-2 focus-visible:ring-sky-500"
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            placeholder="Enter your answer"
                            disabled={submitting}
                          />
                        </label>
                      ) : (
                        <textarea
                          className="w-full h-64 bg-[#1e1e1e] border border-gray-700 rounded-lg p-4 font-mono text-sm text-gray-300 focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none resize-none"
                          value={answer}
                          onChange={(e) => setAnswer(e.target.value)}
                          placeholder={challenge.starter_code || "Write your code here..."}
                          disabled={submitting}
                        />
                      )}
                      {challenge.starter_code && challenge.type === "code" && (
                        <p className="mt-2 text-xs text-gray-500">
                          Starter code provided above. Modify it to complete the challenge.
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
                          <Loader2 className="size-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Answer"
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
                    <Terminal className="size-4 text-sky-500" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Type</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {challenge.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Award className="size-4 text-amber-500" />
                    <div>
                      <p className="text-sm font-medium text-foreground">XP Reward</p>
                      <p className="text-xs text-muted-foreground">
                        {challenge.xp_points} XP
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="size-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Attempts</p>
                      <p className="text-xs text-muted-foreground">
                        {userProgress.find((p) => p.challenge_id === challenge.id)?.attempts ?? 0}
                      </p>
                    </div>
                  </div>
                  {result && (
                    <div
                      className={cn(
                        "p-3 rounded-lg text-sm",
                        result.correct
                          ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                          : "bg-destructive/10 border border-destructive/20 text-destructive dark:text-destructive/400",
                      )}
                    >
                      {result.correct ? (
                        <>
                          <Check className="mr-2 size-4" />
                          {result.message}
                        </>
                      ) : (
                        <>
                          <X className="mr-2 size-4" />
                          {result.message}
                        </>
                      )}
                    </div>
                  )}
                  {submitError && (
                    <div className="p-3 rounded-lg text-sm bg-destructive/10 border border-destructive/20 text-destructive dark:text-destructive/400">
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
        )}

        <div className="mt-8 flex justify-end">
          <Link to="/learn" className="text-sm text-muted-foreground hover:text-foreground">
            ← Back to curriculum
          </Link>
        </div>
      </div>
    </div>
  );
}
