import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Loader2,
  Send,
  Terminal,
  HelpCircle,
  Sparkles,
  XCircle,
} from "lucide-react";

import {
  getChallengesByLesson,
  getUserChallengeProgress,
  submitChallengeAttempt,
  type ChallengeAttemptResponse,
} from "@/lib/api-service";
import type { ChallengeRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type HandsOnPracticeProps = {
  lessonSlug: string;
  accessToken: string | null;
  onChallengeCompleted?: () => void;
};

type ParsedQuiz = {
  prompt: string;
  options: { key: string; label: string }[];
};

function parseMultipleChoice(instructions: string): ParsedQuiz | null {
  const match = instructions.match(
    /^([\s\S]*?)\s+A\)\s+([\s\S]+?)\s+B\)\s+([\s\S]+?)\s+C\)\s+([\s\S]+?)\s+D\)\s+([\s\S]+)$/,
  );
  if (!match) return null;
  return {
    prompt: match[1].trim(),
    options: [
      { key: "a", label: match[2].trim() },
      { key: "b", label: match[3].trim() },
      { key: "c", label: match[4].trim() },
      { key: "d", label: match[5].trim() },
    ],
  };
}

function splitPromptAndBlock(instructions: string): {
  prompt: string;
  block: string | null;
} {
  const idx = instructions.indexOf("\n\n");
  if (idx === -1) return { prompt: instructions, block: null };
  return {
    prompt: instructions.slice(0, idx).trim(),
    block: instructions.slice(idx + 2).trim(),
  };
}

export function ChallengeCard({
  challenge,
  alreadyCompleted,
  accessToken,
  onCompleted,
}: {
  challenge: ChallengeRecord;
  alreadyCompleted: boolean;
  accessToken: string | null;
  onCompleted?: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ChallengeAttemptResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(alreadyCompleted);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    setCompleted(alreadyCompleted);
  }, [alreadyCompleted]);

  const parsedQuiz = useMemo(
    () =>
      challenge.type === "quiz"
        ? parseMultipleChoice(challenge.instructions)
        : null,
    [challenge.type, challenge.instructions],
  );

  const splitContent = useMemo(
    () => splitPromptAndBlock(challenge.instructions),
    [challenge.instructions],
  );

  const typeMeta =
    challenge.type === "terminal"
      ? { label: "Terminal Lab", Icon: Terminal }
      : challenge.type === "code"
        ? { label: "Code Challenge", Icon: Code2 }
        : { label: "Quick Check", Icon: HelpCircle };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = answer.trim();
    if (!trimmed || !accessToken || submitting) return;

    setSubmitting(true);
    setError(null);
    const timeSpent = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );

    try {
      const res = await submitChallengeAttempt(
        accessToken,
        challenge.id,
        trimmed,
        timeSpent,
      );
      setResult(res);
      if (res.correct || res.completed) {
        setCompleted(true);
        onCompleted?.();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit answer right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-[16px] border-2 p-5 transition-colors",
        completed
          ? "border-[#cdeeb0] bg-[#eefbe3]/50 dark:border-emerald-500/35 dark:bg-emerald-500/10"
          : "border-[#e5e7eb] bg-[#f8fafc] dark:border-border dark:bg-secondary/35",
      )}
    >
      {/* Challenge header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#4b5263] ring-1 ring-[#e5e7eb] dark:bg-card dark:text-muted-foreground dark:ring-border">
              <typeMeta.Icon className="size-3.5 text-[#58cc02]" />
              {typeMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1eaff] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5b2bb5] tabular-nums dark:bg-violet-500/20 dark:text-violet-300">
              +{challenge.xp_points} XP
            </span>
            {completed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#58cc02] px-2.5 py-0.5 text-[11px] font-extrabold text-[#123000]">
                <CheckCircle2 className="size-3" />
                Solved
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            {challenge.title}
          </h3>
          {challenge.description ? (
            <p className="mt-0.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
              {challenge.description}
            </p>
          ) : null}
        </div>
      </div>

      {/* Instructions & Input Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        {parsedQuiz ? (
          <>
            <p className="text-[14.5px] font-semibold leading-relaxed text-[#1f2430] dark:text-foreground">
              {parsedQuiz.prompt}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {parsedQuiz.options.map((opt) => {
                const selected = answer === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswer(opt.key)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-[12px] border-2 px-3.5 py-2.5 text-left text-[13.5px] font-bold transition-all",
                      selected
                        ? "border-[#58cc02] bg-[#eefbe3] text-[#1f2430] dark:bg-[#58cc02]/20 dark:text-white"
                        : "border-[#e5e7eb] bg-white text-[#1f2430] hover:border-[#58cc02]/60 dark:border-border dark:bg-card dark:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-extrabold uppercase",
                        selected
                          ? "bg-[#58cc02] text-[#123000]"
                          : "bg-[#f1f5f9] text-[#4b5263] dark:bg-muted dark:text-muted-foreground",
                      )}
                    >
                      {opt.key}
                    </span>
                    <span className="min-w-0 leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p className="text-[14.5px] font-semibold leading-relaxed text-[#1f2430] dark:text-foreground">
              {splitContent.prompt}
            </p>
            {splitContent.block ? (
              <pre className="overflow-x-auto rounded-[12px] border border-[#1f2937] bg-[#0d1117] p-4 font-mono text-[12.5px] leading-relaxed text-[#e6edf3]">
                <code>{splitContent.block}</code>
              </pre>
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex h-11 flex-1 items-center gap-2 rounded-[12px] border-2 border-[#e5e7eb] bg-white px-3.5 transition-colors focus-within:border-[#58cc02] dark:border-border dark:bg-card">
                {challenge.type === "terminal" ? (
                  <span className="font-mono text-[13px] font-bold text-[#58cc02]">
                    $
                  </span>
                ) : null}
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder={
                    challenge.type === "terminal"
                      ? "Enter command output or PID..."
                      : challenge.type === "code"
                        ? challenge.starter_code ?? "Enter the missing C constant/token..."
                        : "Type your answer..."
                  }
                  className={cn(
                    "min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[#1f2430] outline-none placeholder:text-[#6b7280] dark:text-foreground dark:placeholder:text-muted-foreground",
                    challenge.type !== "quiz" && "font-mono",
                  )}
                />
              </div>
            </div>
          </>
        )}

        {/* Submit Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={!answer.trim() || !accessToken || submitting}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border-b-4 border-[#3c8c02] bg-[#58cc02] px-5 text-[13.5px] font-extrabold text-[#123000] transition-all hover:bg-[#65dc0d] active:translate-y-[1px] active:border-b-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            {completed ? "Re-check answer" : "Submit answer"}
          </button>

          {result?.xpEarned ? (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] font-bold text-[#2b6b00] dark:text-[#74eb1f]">
              <Sparkles className="size-3.5" />+{result.xpEarned} XP awarded!
            </span>
          ) : null}
        </div>

        {/* Feedback Banner */}
        {error ? (
          <div className="flex items-center gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
            <XCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {result ? (
          <div
            role="status"
            className={cn(
              "flex items-center gap-2 rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold",
              result.correct
                ? "border-[#cdeeb0] bg-[#eefbe3] text-[#2b6b00] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
            )}
          >
            {result.correct ? (
              <CheckCircle2 className="size-4 shrink-0 text-[#58cc02]" />
            ) : (
              <XCircle className="size-4 shrink-0" />
            )}
            <span>
              {result.message}
              {result.newlyAwardedBadges?.length
                ? ` Unlocked badge: ${result.newlyAwardedBadges.map((b) => b.badge.name).join(", ")}`
                : ""}
            </span>
          </div>
        ) : null}
      </form>
    </div>
  );
}

export function HandsOnPractice({
  lessonSlug,
  accessToken,
  onChallengeCompleted,
}: HandsOnPracticeProps) {
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setChallenges([]);

    Promise.all([
      getChallengesByLesson(lessonSlug).catch(() => []),
      accessToken
        ? getUserChallengeProgress(accessToken).catch(() => [])
        : Promise.resolve([]),
    ]).then(([lessonChallenges, userProgress]) => {
      if (!active) return;
      setChallenges(lessonChallenges);
      setSolvedIds(
        new Set(
          userProgress.filter((p) => p.completed).map((p) => p.challenge_id),
        ),
      );
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [lessonSlug, accessToken]);

  if (loading || challenges.length === 0) {
    return null;
  }

  return (
    <section
      id="hands-on-practice"
      className="scroll-mt-24 rounded-[16px] border border-solid border-[#e5e7eb] bg-white px-5 py-6 dark:border-border dark:bg-card sm:px-7"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#3c8c02] dark:text-[#74eb1f]">
            Interactive Challenge
          </p>
          <h2 className="mt-0.5 text-[20px] font-extrabold text-[#1f2430] dark:text-foreground">
            Hands-On Practice
          </h2>
        </div>
        <span className="rounded-full bg-[#eefbe3] px-3 py-1 text-[12px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/15 dark:text-emerald-300">
          {challenges.filter((c) => solvedIds.has(c.id)).length} /{" "}
          {challenges.length} solved
        </span>
      </div>

      <div className="space-y-4">
        {challenges.map((challenge) => (
          <ChallengeCard
            key={challenge.id}
            challenge={challenge}
            alreadyCompleted={solvedIds.has(challenge.id)}
            accessToken={accessToken}
            onCompleted={() => {
              setSolvedIds((prev) => new Set(prev).add(challenge.id));
              onChallengeCompleted?.();
            }}
          />
        ))}
      </div>
    </section>
  );
}
