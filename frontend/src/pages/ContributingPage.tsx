import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  GitFork,
  History,
  Image,
  Languages,
  Pencil,
  PlusCircle,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { BrandLogo } from "@/components/brand-logo";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

const GITHUB_OWNER = "JEEVANANTHAMP12";
const GITHUB_REPO = "OperatingSystemweb";
const GITHUB_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

const CONTRIBUTE_CARDS = [
  {
    title: "Fix a mistake",
    description: "Correct errors and improve content.",
    Icon: Pencil,
    href: `${GITHUB_URL}/issues/new?template=bug_report.md`,
  },
  {
    title: "Improve diagrams",
    description: "Make concepts visual and clear.",
    Icon: Image,
    href: `${GITHUB_URL}/tree/main/frontend/src/components`,
  },
  {
    title: "Translate lessons",
    description: "Help learners in their language.",
    Icon: Languages,
    href: `${GITHUB_URL}/issues/new?template=feature_request.md&title=Translation%3A+`,
  },
  {
    title: "Add new content",
    description: "Introduce new OS topics.",
    Icon: PlusCircle,
    href: `${GITHUB_URL}/tree/main/frontend/content/lessons`,
  },
];

type RepoStats = {
  commits: number;
  stars: number;
  forks: number;
  isPublic: boolean;
};

type LatestCommit = {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
};

const FALLBACK_RECENT_COMMITS: LatestCommit[] = [
  {
    sha: "14b7546",
    message: "Unify brand button, card shade, and hover tokens",
    author: GITHUB_OWNER,
    date: new Date(Date.now() - 4 * 60_000).toISOString(),
    url: `${GITHUB_URL}/commits/main`,
  },
  {
    sha: "f5a1307",
    message: "Add live latest commit strip to Repository Activity card",
    author: GITHUB_OWNER,
    date: new Date(Date.now() - 12 * 60_000).toISOString(),
    url: `${GITHUB_URL}/commits/main`,
  },
  {
    sha: "2298b13",
    message: "Expand curriculum to 13 modules, 53 lessons & 32 challenges",
    author: GITHUB_OWNER,
    date: new Date(Date.now() - 60 * 60_000).toISOString(),
    url: `${GITHUB_URL}/commits/main`,
  },
];

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return "recently";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return `${Math.floor(diffDay / 30)}mo ago`;
}

type ContributorItem = {
  login: string;
  role: string;
  badge: string;
  url: string;
};

const FALLBACK_STATS: RepoStats = {
  commits: 88,
  stars: 1,
  forks: 0,
  isPublic: true,
};

const FALLBACK_CONTRIBUTORS: ContributorItem[] = [
  {
    login: GITHUB_OWNER,
    role: "Repository Owner",
    badge: "Maintainer",
    url: `https://github.com/${GITHUB_OWNER}`,
  },
];

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted browsers.
    }
  }

  return (
    <div className="overflow-hidden rounded-[14px] border border-solid border-[#d6e6d9] bg-[#f3f9f4]">
      <div className="flex items-center justify-between border-b border-solid border-[#d6e6d9] bg-[#eaf4ec] px-3.5 py-2">
        <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[11.5px] font-medium text-[#3d4a42]">
          {label ?? "terminal"}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2 py-0.5 font-['Figtree',system-ui,sans-serif] text-[12px] font-semibold text-[#1e7a47] transition-colors hover:bg-white"
        >
          {copied ? (
            <>
              <Check className="size-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] leading-[20px] text-[#1f2a24]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ContributingPage() {
  const [stats, setStats] = useState<RepoStats>(FALLBACK_STATS);
  const [contributors, setContributors] = useState<ContributorItem[]>(
    FALLBACK_CONTRIBUTORS,
  );
  const [recentCommits, setRecentCommits] = useState<LatestCommit[]>(
    FALLBACK_RECENT_COMMITS,
  );

  useEffect(() => {
    let active = true;

    async function loadGithubData() {
      try {
        const [repoRes, commitsRes, contribRes] = await Promise.all([
          fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`),
          fetch(
            `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits?per_page=3`,
          ),
          fetch(
            `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contributors?per_page=100`,
          ),
        ]);

        if (!active) return;

        let nextCommits = FALLBACK_STATS.commits;
        if (commitsRes.ok) {
          const link = commitsRes.headers.get("Link") ?? "";
          const match = link.match(/[?&]page=(\d+)>;\s*rel="last"/i);
          if (match) {
            nextCommits = Number.parseInt(match[1], 10);
          }
          const list = (await commitsRes.json()) as Array<{
            sha?: string;
            html_url?: string;
            commit?: { message?: string; author?: { name?: string; date?: string } };
            author?: { login?: string } | null;
          }>;
          if (Array.isArray(list) && list.length > 0) {
            const parsed = list
              .slice(0, 3)
              .filter((c) => Boolean(c?.sha))
              .map((c) => ({
                sha: (c.sha ?? "").slice(0, 7),
                message:
                  c.commit?.message?.split("\n")[0]?.trim() ||
                  "Updated repository",
                author:
                  c.author?.login || c.commit?.author?.name || GITHUB_OWNER,
                date: c.commit?.author?.date || "",
                url: c.html_url || `${GITHUB_URL}/commits/main`,
              }));
            if (parsed.length > 0) {
              setRecentCommits(parsed);
            }
          }
        }

        if (repoRes.ok) {
          const repo = (await repoRes.json()) as {
            stargazers_count?: number;
            forks_count?: number;
            private?: boolean;
          };
          setStats({
            commits: nextCommits,
            stars: repo.stargazers_count ?? FALLBACK_STATS.stars,
            forks: repo.forks_count ?? FALLBACK_STATS.forks,
            isPublic: !repo.private,
          });
        }

        if (contribRes.ok) {
          const list = (await contribRes.json()) as Array<{
            login?: string;
            html_url?: string;
            contributions?: number;
          }>;
          if (Array.isArray(list) && list.length > 0) {
            setContributors(
              list.map((c) => {
                const login = c.login ?? GITHUB_OWNER;
                const isOwner = login.toLowerCase() === GITHUB_OWNER.toLowerCase();
                return {
                  login,
                  role: isOwner
                    ? "Repository Owner"
                    : `${c.contributions ?? 1} ${(c.contributions ?? 1) === 1 ? "contribution" : "contributions"}`,
                  badge: isOwner ? "Maintainer" : "Contributor",
                  url: c.html_url ?? `https://github.com/${login}`,
                };
              }),
            );
          }
        }
      } catch {
        // Keep clean fallback stats if GitHub API is rate-limited or offline.
      }
    }

    void loadGithubData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[#eef6ef] font-['Figtree',system-ui,sans-serif] text-[#1f2a24]">
      <header className="sticky top-0 z-40 border-b border-solid border-[#d6e6d9] bg-[#eef6ef]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="OSLearn Home"
            className="rounded-[12px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2fa866]"
          >
            <BrandLogo size="md" tone="light" />
          </Link>

          <div className="flex items-center gap-2.5">
            <a
              href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-4 text-[14px] font-semibold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] sm:inline-flex"
            >
              <span>View on GitHub</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2fa866] px-4 text-[14px] font-bold text-[#0b2414] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35b871]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {/* Handbook Hero — distinct from the home page marketing section */}
        <section className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0_14px_40px_-24px_rgba(23,33,28,0.16)] sm:p-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#eef6ef] px-3.5 py-1.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[11.5px] font-semibold uppercase tracking-wider text-[#1e7a47]">
                <BookOpen className="size-3.5" aria-hidden="true" />
                <span>Contributor Handbook</span>
              </div>

              <h1 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#1f2a24] sm:text-[44px]">
                Ship your first pull request
              </h1>

              <p className="mt-3 text-[16px] leading-[1.6] text-[#42524a]">
                A practical guide to adding lessons, improving diagrams, fixing
                bugs, and keeping OSLearn accurate across all{" "}
                <strong>13 modules, 53 lessons, and 32 challenges</strong>.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <a
                href={`${GITHUB_URL}/issues?q=is%3Aopen+is%3Aissue+label%3A%22good+first+issue%22`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2fa866] px-5 text-[14px] font-bold text-[#0b2414] hover:shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#35b871]"
              >
                <GitHubIcon className="size-4" />
                <span>Good first issues</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* 4-Step PR Workflow Strip */}
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", title: "Pick a task", note: "Open or claim an issue first." },
              { step: "02", title: "Branch cleanly", note: "Use feat/, fix/, or content/." },
              { step: "03", title: "Verify locally", note: "Run typecheck, lint & tests." },
              { step: "04", title: "Open a PR", note: "Keep scope focused & clear." },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-[16px] border border-solid border-[#d6e6d9] bg-[#f6fbf7] px-4 py-3.5"
              >
                <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[11px] font-bold text-[#2fa866]">
                  STEP {s.step}
                </span>
                <p className="mt-1 text-[14.5px] font-bold text-[#1f2a24]">
                  {s.title}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#5b6b62]">
                  {s.note}
                </p>
              </div>
            ))}
          </div>

          {/* Quick Jump Links */}
          <nav
            aria-label="Handbook sections"
            className="mt-6 flex flex-wrap gap-2 border-t border-solid border-[#e6efe8] pt-5"
          >
            {[
              { href: "#guide", label: "Contribution areas" },
              { href: "#workflow", label: "Branches & PRs" },
              { href: "#verify", label: "Pre-PR checks" },
              { href: "#standards", label: "Code standards" },
              { href: "#security", label: "Security" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-solid border-[#d6e6d9] bg-[#f6fbf7] px-3.5 py-1.5 text-[13px] font-semibold text-[#3d4a42] transition-colors hover:border-[#2fa866] hover:bg-[#eef6ef] hover:text-[#1e7a47]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </section>

        {/* Choose How to Contribute — 4-card row */}
        <section className="mt-8">
          <h2 className="flex items-center gap-2.5 font-['Gabarito',system-ui,sans-serif] text-[20px] font-bold text-[#1f2a24]">
            <span
              aria-hidden="true"
              className="inline-block h-5 w-1 rounded-full bg-[#2fa866]"
            />
            <span>Choose how to contribute</span>
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CONTRIBUTE_CARDS.map(({ title, description, Icon, href }) => (
              <a
                key={title}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group relative flex min-h-[118px] items-start gap-3.5 rounded-[18px] border border-solid border-[#d6e6d9] bg-white p-5 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866]/50 hover:shadow-[0px_24px_54px_-22px_rgba(47,168,102,0.28)] hover:bg-[#f6fbf7]"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef6ef] text-[#2fa866] transition-colors group-hover:bg-[#2fa866] group-hover:text-[#0b2414] hover:shadow-md">
                  <Icon className="size-5" aria-hidden="true" />
                </span>

                <div className="min-w-0 pr-5">
                  <h3 className="text-[15.5px] font-bold leading-snug text-[#1f2a24]">
                    {title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.45] text-[#5b6b62]">
                    {description}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="absolute bottom-3.5 right-3.5 flex size-6 items-center justify-center rounded-full border border-solid border-[#2fa866]/40 text-[#2fa866] transition-all group-hover:translate-x-0.5 group-hover:border-[#2fa866] group-hover:bg-[#eef6ef]"
                >
                  <ArrowRight className="size-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Bottom Stats & Contributors Row */}
        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Repository Activity */}
          <div className="relative overflow-hidden rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.18)]">
            <div className="relative">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1e7a47] text-white">
                    <GitHubIcon className="size-6" />
                  </span>
                  <div>
                    <h2 className="font-['Gabarito',system-ui,sans-serif] text-[19px] font-bold leading-tight text-[#1f2a24]">
                      Repository Activity
                    </h2>
                    <p className="text-[12.5px] font-medium text-[#5b6b62]">
                      Latest updates from our GitHub repository
                    </p>
                  </div>
                </div>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-solid border-[#d6e6d9] bg-[#eef6ef] px-3.5 text-[12.5px] font-bold text-[#1e7a47] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] hover:bg-[#e3f4e9]"
                >
                  <span>View on GitHub</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Stats + Sparkline Row */}
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-start gap-5 sm:gap-7">
                  <a
                    href={`${GITHUB_URL}/commits/main`}
                    target="_blank"
                    rel="noreferrer"
                    className="border-r border-solid border-[#d6e6d9] pr-5 sm:pr-7"
                  >
                    <p className="font-['Gabarito',system-ui,sans-serif] text-[30px] font-extrabold leading-none tabular-nums text-[#1f2a24]">
                      {stats.commits}
                    </p>
                    <p className="mt-1 text-[12.5px] font-medium text-[#5b6b62]">
                      Commits
                    </p>
                  </a>

                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="border-r border-solid border-[#d6e6d9] pr-5 sm:pr-7"
                  >
                    <p className="inline-flex items-center gap-1 font-['Gabarito',system-ui,sans-serif] text-[24px] font-extrabold leading-none tabular-nums text-[#1f2a24]">
                      <Star className="size-4 fill-[#1f2a24] text-[#1f2a24]" aria-hidden="true" />
                      {stats.stars}
                    </p>
                    <p className="mt-1.5 text-[12.5px] font-medium text-[#5b6b62]">
                      {stats.stars === 1 ? "Star" : "Stars"}
                    </p>
                  </a>

                  <a
                    href={`${GITHUB_URL}/fork`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <p className="inline-flex items-center gap-1 font-['Gabarito',system-ui,sans-serif] text-[24px] font-extrabold leading-none tabular-nums text-[#1f2a24]">
                      <GitFork className="size-4 text-[#1f2a24]" aria-hidden="true" />
                      {stats.forks}
                    </p>
                    <p className="mt-1.5 text-[12.5px] font-medium text-[#5b6b62]">
                      {stats.forks === 1 ? "Fork" : "Forks"}
                    </p>
                  </a>
                </div>

                {/* Branded Commit Trend Sparkline */}
                <div className="relative flex flex-col items-end">
                  <span className="mb-1 rounded-full bg-[#eef6ef] px-2.5 py-0.5 text-[11px] font-bold text-[#1e7a47] ring-1 ring-[#d6e6d9] tabular-nums">
                    {stats.commits} commits
                  </span>
                  <svg
                    viewBox="0 0 150 48"
                    className="h-12 w-[150px] overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="oslearn-contrib-spark-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2fa866" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#2fa866" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M2,38 Q22,34 38,24 T74,28 T112,15 T148,6 L148,46 L2,46 Z"
                      fill="url(#oslearn-contrib-spark-fill)"
                    />
                    <path
                      d="M2,38 Q22,34 38,24 T74,28 T112,15 T148,6"
                      fill="none"
                      stroke="#2fa866"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    {[
                      [2, 38],
                      [38, 24],
                      [74, 28],
                      [112, 15],
                      [148, 6],
                    ].map(([cx, cy], idx) => (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r={idx === 4 ? 3.5 : 2.6}
                        fill={idx === 4 ? "#2fa866" : "#ffffff"}
                        stroke="#2fa866"
                        strokeWidth="1.8"
                      />
                    ))}
                  </svg>
                </div>
              </div>

              {/* Recent Activity Timeline */}
              <div className="mt-5 border-t border-solid border-[#d6e6d9]/80 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[15px] font-bold text-[#1f2a24]">
                    <History className="size-4 text-[#2fa866]" aria-hidden="true" />
                    <span>Recent Activity</span>
                  </h3>
                  <a
                    href={`${GITHUB_URL}/commits/main`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12.5px] font-bold text-[#1e7a47] hover:underline"
                  >
                    See all →
                  </a>
                </div>

                <div className="relative mt-3 space-y-2.5 pl-4">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-3 left-[4px] top-3 w-px bg-[#d6e6d9]"
                  />
                  {recentCommits.slice(0, 3).map((commit, idx) => {
                    const Icon = idx === 0 ? FileText : idx === 1 ? History : Image;
                    return (
                      <a
                        key={commit.sha}
                        href={commit.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative flex items-center gap-3 rounded-[12px] p-1.5 transition-colors hover:bg-[#f6fbf7]"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[15px] size-2 rounded-full bg-[#2fa866] ring-2 ring-white"
                        />
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eef6ef] text-[#1e7a47] transition-colors group-hover:bg-[#2fa866] group-hover:text-[#0b2414]">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-[#1f2a24]">
                            {commit.message}
                          </p>
                          <p className="text-[11.5px] text-[#5b6b62]">
                            {formatRelativeTime(commit.date)}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Meet the Contributors */}
          <div className="flex flex-col rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.18)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[18px] font-bold text-[#1f2a24]">
                <Users className="size-5 text-[#2fa866]" aria-hidden="true" />
                <span>Meet the Contributors</span>
              </h2>
              <span className="rounded-full bg-[#eef6ef] px-2.5 py-0.5 text-[12px] font-bold text-[#1e7a47] tabular-nums">
                {contributors.length}
              </span>
            </div>

            <div className="mt-4 max-h-[300px] space-y-3 overflow-y-auto pr-1">
              {contributors.map((person) => (
                <a
                  key={person.login}
                  href={person.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-[14px] p-1.5 transition-colors hover:bg-[#f6fbf7]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#1f2a24] text-white">
                      <GitHubIcon className="size-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-['Gabarito',system-ui,sans-serif] text-[16px] font-bold text-[#1f2a24]">
                        {person.login}
                      </p>
                      <p className="text-[13px] font-medium text-[#5b6b62]">
                        {person.role}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eef6ef] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#1e7a47]">
                    <Star className="size-3.5 fill-[#2fa866] text-[#2fa866]" aria-hidden="true" />
                    {person.badge}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Detailed Contribution Guide (scroll target for button) */}
        <div id="guide" className="mt-14 scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-solid border-[#d6e6d9] pt-10">
            <h2 className="flex items-center gap-2.5 font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
              <span
                aria-hidden="true"
                className="inline-block h-6 w-1 rounded-full bg-[#2fa866]"
              />
              <span>Contribution Guide</span>
            </h2>
            <a
              href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#2fa866] hover:underline"
            >
              <span>Open CONTRIBUTING.md</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>

          <section
            id="workflow"
            className="scroll-mt-24 space-y-4 rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
          >
            <h3 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[20px] font-bold text-[#1f2a24]">
              <GitBranch className="size-5 text-[#2fa866]" aria-hidden="true" />
              <span>Branches, commits &amp; pull requests</span>
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[16px] bg-[#f6fbf7] p-4">
                <p className="text-[14.5px] font-bold text-[#1f2a24]">
                  Branch naming
                </p>
                <ul className="mt-2 space-y-1.5 text-[13.5px] text-[#3d4a42]">
                  <li>
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">feat/&lt;name&gt;</code>{" "}
                    — new features or pages
                  </li>
                  <li>
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">fix/&lt;name&gt;</code>{" "}
                    — bug fixes or security hardening
                  </li>
                  <li>
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">content/&lt;name&gt;</code>{" "}
                    — lessons or diagrams
                  </li>
                  <li>
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">docs/&lt;name&gt;</code>{" "}
                    — documentation updates
                  </li>
                  <li>
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">refactor/&lt;name&gt;</code>{" "}
                    /{" "}
                    <code className="font-['DM_Mono','JetBrains_Mono',monospace]">chore/&lt;name&gt;</code>{" "}
                    — cleanup or tooling
                  </li>
                </ul>
              </div>

              <div className="rounded-[16px] bg-[#f6fbf7] p-4">
                <p className="text-[14.5px] font-bold text-[#1f2a24]">
                  Pull request checklist
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[13.5px] text-[#3d4a42]">
                  <li>Rebase onto the latest upstream main branch.</li>
                  <li>Keep one focused scope per PR.</li>
                  <li>Fill out the PR template clearly.</li>
                  <li>Attach before/after screenshots for UI changes (desktop &amp; mobile).</li>
                </ol>
              </div>
            </div>

            <CodeBlock
              label="conventional commits"
              code={`feat: add virtual memory TLB diagram
fix: prevent horizontal overflow in tablet landing header
content: clarify Banker's algorithm safety sequence example
docs: expand contributing guide with local setup steps`}
            />
          </section>

          <section
            id="verify"
            className="scroll-mt-24 space-y-4 rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
          >
            <h3 className="font-['Gabarito',system-ui,sans-serif] text-[20px] font-bold text-[#1f2a24]">
              Pre-PR verification
            </h3>
            <p className="text-[15px] text-[#3d4a42]">
              GitHub Actions runs these four checks on every pull request targeting{" "}
              <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px]">
                main
              </code>
              . Run them locally before opening or updating a PR:
            </p>
            <CodeBlock
              label="bash"
              code={`npm run typecheck   # TypeScript checks across frontend & backend
npm run lint        # ESLint check across @os-learn/frontend
npm test            # Backend & frontend test suites
npm run build:all   # Production frontend & backend builds`}
            />
          </section>

          <section
            id="standards"
            className="scroll-mt-24 grid gap-5 md:grid-cols-2"
          >
            <div className="rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-7">
              <h3 className="font-['Gabarito',system-ui,sans-serif] text-[20px] font-bold text-[#1f2a24]">
                Code standards
              </h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[14.5px] leading-[23px] text-[#3d4a42]">
                <li>
                  <strong>Strict TypeScript:</strong> Avoid <code>any</code>; explicitly
                  type props, payloads, and hooks.
                </li>
                <li>
                  <strong>UI Consistency:</strong> Reuse primitives in{" "}
                  <code>frontend/components/ui/</code> and the theme tokens in{" "}
                  <code>globals.css</code>.
                </li>
                <li>
                  <strong>Server Validation:</strong> Validate backend inputs with Zod
                  and keep RBAC checks server-side.
                </li>
                <li>
                  <strong>Accessibility &amp; Motion:</strong> Support keyboard navigation,
                  <code>aria-*</code> labels, and <code>prefers-reduced-motion</code>.
                </li>
                <li>
                  <strong>No Secrets in Git:</strong> Never commit <code>.env</code>, API
                  keys, or SMTP credentials.
                </li>
              </ul>
            </div>

            <div
              id="security"
              className="scroll-mt-24 rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-7"
            >
              <h3 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[20px] font-bold text-[#1f2a24]">
                <ShieldAlert className="size-5 text-[#2fa866]" aria-hidden="true" />
                <span>Reporting bugs &amp; security</span>
              </h3>
              <p className="mt-3 text-[14.5px] leading-[24px] text-[#3d4a42]">
                Search{" "}
                <a
                  href={`${GITHUB_URL}/issues`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#1e7a47] underline underline-offset-2"
                >
                  existing issues
                </a>{" "}
                first, then file a bug report with reproduction steps, environment
                details, and console/network output.
              </p>
              <p className="mt-3 text-[14.5px] leading-[24px] text-[#3d4a42]">
                Never disclose security vulnerabilities in a public issue or PR.
                Follow{" "}
                <a
                  href={`${GITHUB_URL}/blob/main/SECURITY.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#1e7a47] underline underline-offset-2"
                >
                  SECURITY.md
                </a>{" "}
                for private reporting.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-solid border-[#d6e6d9] bg-white py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-[14px] text-[#5b6b62] sm:px-6">
          <span>© 2026 OSLearn · Every fix helps someone learn</span>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/privacy" className="hover:text-[#1e7a47]">
              Privacy
            </Link>
            <Link to="/cookies" className="hover:text-[#1e7a47]">
              Cookies
            </Link>
            <Link to="/" className="hover:text-[#1e7a47]">
              Home
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
