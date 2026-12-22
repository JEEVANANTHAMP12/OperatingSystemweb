import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  GitFork,
  Heart,
  Highlighter,
  History,
  Image,
  Info,
  Languages,
  Mail,
  Menu,
  Minus,
  MonitorSmartphone,
  Pencil,
  Play,
  PlusCircle,
  RefreshCw,
  Star,
  SunMoon,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";

import { BrandLogo } from "@/components/brand-logo";
import { hasCookieConsent } from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";
import { isHttpsUrl } from "@/lib/url";

const GITHUB_REPO = "JEEVANANTHAMP12/OperatingSystemweb";
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
const CONTRIBUTORS_API = `https://api.github.com/repos/${GITHUB_REPO}/contributors?per_page=100`;
const REPO_API = `https://api.github.com/repos/${GITHUB_REPO}`;
const CACHE_KEY = "os_learn_contributors_v2";
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const MIN_FOCUS_REFETCH_MS = 60 * 1000;

interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
  type?: string;
}

interface RepoStats {
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
}

interface LatestCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

interface ContributorSnapshot {
  contributors: Contributor[];
  repoStats: RepoStats | null;
  latestCommit?: LatestCommit | null;
  recentCommits?: LatestCommit[];
  fetchedAt: number;
}

const FALLBACK_RECENT_COMMITS: LatestCommit[] = [
  {
    sha: "14b7546",
    message: "Unify brand button, card shade, and hover tokens",
    author: "JEEVANANTHAMP12",
    date: new Date(Date.now() - 4 * 60_000).toISOString(),
    url: `${GITHUB_URL}/commits/main`,
  },
  {
    sha: "f5a1307",
    message: "Add live latest commit strip to Repository Activity card",
    author: "JEEVANANTHAMP12",
    date: new Date(Date.now() - 12 * 60_000).toISOString(),
    url: `${GITHUB_URL}/commits/main`,
  },
  {
    sha: "2298b13",
    message: "Expand curriculum to 13 modules, 53 lessons & 32 challenges",
    author: "JEEVANANTHAMP12",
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

function parseRecentCommits(raw: unknown): LatestCommit[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const results: LatestCommit[] = [];
  for (const entry of raw.slice(0, 3)) {
    const parsed = parseLatestCommit([entry]);
    if (parsed) results.push(parsed);
  }
  return results;
}

function parseLatestCommit(raw: unknown): LatestCommit | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const item = raw[0] as {
    sha?: unknown;
    html_url?: unknown;
    commit?: { message?: unknown; author?: { name?: unknown; date?: unknown } };
    author?: { login?: unknown } | null;
  };
  if (typeof item.sha !== "string" || !item.sha) return null;
  const rawMessage =
    typeof item.commit?.message === "string" ? item.commit.message : "";
  const firstLine = rawMessage.split("\n")[0]?.trim() || "Updated repository";
  const author =
    (typeof item.author?.login === "string" && item.author.login) ||
    (typeof item.commit?.author?.name === "string" && item.commit.author.name) ||
    "contributor";
  const date =
    typeof item.commit?.author?.date === "string"
      ? item.commit.author.date
      : "";
  const url =
    typeof item.html_url === "string" &&
    isHttpsUrl(item.html_url, ["github.com", "www.github.com"])
      ? item.html_url
      : `${GITHUB_URL}/commits/main`;
  return { sha: item.sha.slice(0, 7), message: firstLine, author, date, url };
}

const FALLBACK_CONTRIBUTORS: Contributor[] = [
  {
    login: "JEEVANANTHAMP12",
    avatar_url: "https://github.com/JEEVANANTHAMP12.png?size=160",
    html_url: "https://github.com/JEEVANANTHAMP12",
    contributions: 47,
  },
  {
    login: "KRISHNAKUMARP20",
    avatar_url: "https://github.com/KRISHNAKUMARP20.png?size=160",
    html_url: "https://github.com/KRISHNAKUMARP20",
    contributions: 5,
  },
  {
    login: "kavinmoorthi",
    avatar_url: "https://github.com/kavinmoorthi.png?size=160",
    html_url: "https://github.com/kavinmoorthi",
    contributions: 1,
  },
];

let inflightSnapshotFetch: Promise<Partial<ContributorSnapshot> | null> | null =
  null;

function isHumanContributor(item: unknown): item is Contributor {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  const login = candidate.login;
  const avatarUrl = candidate.avatar_url;
  const htmlUrl = candidate.html_url;
  const contributions = candidate.contributions;
  const type = candidate.type;

  if (
    typeof login !== "string" ||
    !login ||
    typeof avatarUrl !== "string" ||
    typeof htmlUrl !== "string" ||
    typeof contributions !== "number" ||
    !Number.isFinite(contributions) ||
    contributions <= 0
  ) {
    return false;
  }

  // The profile link must be a real GitHub page and the avatar a real https
  // image — a poisoned API response can never become a `javascript:` link.
  if (
    !isHttpsUrl(htmlUrl, ["github.com", "www.github.com"]) ||
    !isHttpsUrl(avatarUrl)
  ) {
    return false;
  }

  return type !== "Bot" && !login.toLowerCase().endsWith("[bot]");
}

function normalizeContributors(raw: unknown): Contributor[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isHumanContributor)
    .sort((a, b) => b.contributions - a.contributions);
}

function parseRepoStats(raw: unknown): RepoStats | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const stars = data.stargazers_count;
  const forks = data.forks_count;
  const issues = data.open_issues_count;

  if (
    typeof stars !== "number" ||
    !Number.isFinite(stars) ||
    typeof forks !== "number" ||
    !Number.isFinite(forks) ||
    typeof issues !== "number" ||
    !Number.isFinite(issues)
  ) {
    return null;
  }

  return {
    stargazers_count: stars,
    forks_count: forks,
    open_issues_count: issues,
  };
}

function readCachedSnapshot(): ContributorSnapshot | null {
  if (typeof window === "undefined" || !hasCookieConsent("preferences")) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const contributors = normalizeContributors(parsed.contributors);
    if (contributors.length === 0) return null;
    return {
      contributors,
      repoStats: parseRepoStats(parsed.repoStats),
      fetchedAt:
        typeof parsed.fetchedAt === "number" ? parsed.fetchedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeCachedSnapshot(snapshot: ContributorSnapshot): void {
  if (typeof window === "undefined" || !hasCookieConsent("preferences")) {
    return;
  }
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

async function fetchGitHubSnapshot(): Promise<Partial<ContributorSnapshot> | null> {
  if (inflightSnapshotFetch) {
    return inflightSnapshotFetch;
  }

  inflightSnapshotFetch = (async () => {
    try {
      const headers = { Accept: "application/vnd.github+json" };
      const [contributorsRes, repoRes, commitsRes] = await Promise.allSettled([
        fetch(CONTRIBUTORS_API, { headers }),
        fetch(REPO_API, { headers }),
        fetch(`https://api.github.com/repos/${GITHUB_REPO}/commits?per_page=3`, {
          headers,
        }),
      ]);

      let contributors: Contributor[] | undefined;
      if (contributorsRes.status === "fulfilled" && contributorsRes.value.ok) {
        const raw = (await contributorsRes.value.json()) as unknown;
        const normalized = normalizeContributors(raw);
        if (normalized.length > 0) {
          contributors = normalized;
        }
      }

      let repoStats: RepoStats | null | undefined;
      if (repoRes.status === "fulfilled" && repoRes.value.ok) {
        const rawRepo = (await repoRes.value.json()) as unknown;
        const parsedStats = parseRepoStats(rawRepo);
        if (parsedStats) {
          repoStats = parsedStats;
        }
      }

      let latestCommit: LatestCommit | null | undefined;
      let recentCommits: LatestCommit[] | undefined;
      if (commitsRes.status === "fulfilled" && commitsRes.value.ok) {
        const rawCommits = (await commitsRes.value.json()) as unknown;
        const parsedList = parseRecentCommits(rawCommits);
        if (parsedList.length > 0) {
          recentCommits = parsedList;
          latestCommit = parsedList[0];
        }
      }

      if (!contributors && !repoStats && !latestCommit) {
        return null;
      }

      return {
        ...(contributors ? { contributors } : {}),
        ...(repoStats ? { repoStats } : {}),
        ...(latestCommit ? { latestCommit } : {}),
        ...(recentCommits ? { recentCommits } : {}),
        fetchedAt: Date.now(),
      };
    } catch {
      return null;
    } finally {
      inflightSnapshotFetch = null;
    }
  })();

  return inflightSnapshotFetch;
}
const HERO_BLOBS_URL =
  "https://res.cloudinary.com/subframe/image/upload/v1797759964/uploads/56319/vls5qzlvpvt8oye4obmu.png";

const MODULES = [
  {
    number: 1,
    title: "How programs run",
    badge: "Start here",
    description:
      "We start at the bottom: what the CPU, memory and interrupts are doing from the moment you hit Enter until the first line of main() runs.",
    progress: 50,
    meta: "5 lessons · 3 h",
  },
  {
    number: 2,
    title: "The kernel and system calls",
    description:
      "Why your program isn't allowed to talk to the hardware directly, and what really happens when it asks the kernel for help.",
    progress: 50,
    meta: "5 lessons · 3 h",
  },
  {
    number: 3,
    title: "Process management",
    description:
      "How the OS juggles dozens of programs on a handful of cores, and how the scheduler decides who goes next.",
    progress: 83.333,
    meta: "7 lessons · 5 h",
  },
  {
    number: 4,
    title: "Threads and concurrency",
    description:
      "Threads let one program do several things at once. They also let it break in strange ways that only show up every hundredth run, and we'll look at why.",
    progress: 66.667,
    meta: "6 lessons · 4 h",
  },
  {
    number: 5,
    title: "Synchronization and deadlock",
    description:
      "Locks, semaphores and condition variables, the classic puzzles that make them click, and how to spot a deadlock before it bites you.",
    progress: 83.333,
    meta: "7 lessons · 5 h",
  },
  {
    number: 6,
    title: "Memory and virtual memory",
    description:
      "How every process gets to believe it has all the memory to itself, and what the OS does when the real memory runs out.",
    progress: 100,
    meta: "8 lessons · 6 h",
  },
  {
    number: 7,
    title: "File systems and storage",
    description:
      "What a file really is on disk, how a directory finds it, and how the system survives a power cut halfway through a write.",
    progress: 66.667,
    meta: "6 lessons · 4 h",
  },
];

const FEATURE_TOGGLES = [
  {
    id: "highlights",
    icon: Highlighter,
    title: "Highlights and notes",
    description: "Mark any passage and jot your own note beside it.",
  },
  {
    id: "bookmarks",
    icon: Bookmark,
    title: "Bookmarks",
    description: "Save a page and jump straight back to it later.",
  },
  {
    id: "sync",
    icon: MonitorSmartphone,
    title: "Picks up where you stopped",
    description: "Start on your laptop and keep reading on your phone.",
  },
  {
    id: "theme",
    icon: SunMoon,
    title: "Read your way",
    description: "Make the text bigger, switch to dark mode, or both.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Can I read on my phone?",
    answer:
      "Yes. Every lesson works in your browser on a phone, tablet or laptop, diagrams included. We save your place as you go, so you can switch devices halfway through a lesson.",
  },
  {
    question: "How long does it take to read the whole course?",
    answer:
      "About 30 hours if you read every lesson and review. Most readers do two or three lessons a week and finish in a few months. There are no deadlines.",
  },
  {
    question: "Can I highlight passages and take notes?",
    answer:
      "Yes. Select any sentence to highlight it or add a note. Everything you save shows up in My library, sorted by lesson, so revising before an exam takes minutes.",
  },
  {
    question: "I'm not a strong C programmer. Will I keep up?",
    answer:
      "If you can read a loop and follow a pointer, you'll be fine. The code examples are short, usually under fifteen lines, and anything unusual is explained in plain English right next to it.",
  },
  {
    question: "I found a mistake. How do I fix it?",
    answer:
      "Tap the pencil at the top of any lesson. It opens that page on GitHub, where you can suggest a change. You don't need to know Git well, and someone on our team will review it and help you get it merged.",
  },
];

const QUICK_CHECK_FEEDBACK: Record<
  "P1" | "P2" | "P3",
  { ok: boolean; text: string }
> = {
  P1: {
    ok: true,
    text: "Right! P1 is on its second turn, from 12 to 16 ms.",
  },
  P2: {
    ok: false,
    text: "Not quite — P2 runs from 4 to 8 ms and again from 16 to 20 ms.",
  },
  P3: {
    ok: false,
    text: "Close! P3 finishes its turn at 12 ms, right before t = 13 ms.",
  },
};

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function BlobCastLanding() {
  const [selectedQuiz, setSelectedQuiz] = useState<"P1" | "P2" | "P3">("P1");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    highlights: true,
    bookmarks: true,
    sync: true,
    theme: true,
  });
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [snapshot, setSnapshot] = useState<ContributorSnapshot>(
    () =>
      readCachedSnapshot() ?? {
        contributors: FALLBACK_CONTRIBUTORS,
        repoStats: null,
        fetchedAt: 0,
      },
  );
  const [isLive, setIsLive] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const lastFetchedRef = useRef<number>(snapshot.fetchedAt);
  const { contributors, repoStats } = snapshot;
  const recentCommits =
    snapshot.recentCommits && snapshot.recentCommits.length > 0
      ? snapshot.recentCommits
      : FALLBACK_RECENT_COMMITS;

  const syncFromGitHub = useCallback(async () => {
    setIsRefreshing(true);
    const result = await fetchGitHubSnapshot();
    if (!isMountedRef.current) return;
    setIsRefreshing(false);

    if (!result) return;

    const now = result.fetchedAt ?? Date.now();
    lastFetchedRef.current = now;
    setIsLive(true);
    setSnapshot((prev) => ({
      contributors: result.contributors ?? prev.contributors,
      repoStats: result.repoStats ?? prev.repoStats,
      latestCommit: result.latestCommit ?? prev.latestCommit,
      recentCommits: result.recentCommits ?? prev.recentCommits,
      fetchedAt: now,
    }));
  }, []);

  useEffect(() => {
    if (!isLive || snapshot.fetchedAt === 0) return;
    writeCachedSnapshot(snapshot);
  }, [isLive, snapshot]);

  useEffect(() => {
    isMountedRef.current = true;

    const kickOffTimer = window.setTimeout(() => {
      void syncFromGitHub();
    }, 0);

    const intervalId = window.setInterval(() => {
      void syncFromGitHub();
    }, REFRESH_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchedRef.current >= MIN_FOCUS_REFETCH_MS) {
        void syncFromGitHub();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMountedRef.current = false;
      window.clearTimeout(kickOffTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [syncFromGitHub]);

  const totalCommits = contributors.reduce(
    (sum, c) => sum + c.contributions,
    0,
  );

  function scrollToId(id: string) {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }

  const quizFeedback = QUICK_CHECK_FEEDBACK[selectedQuiz];

  return (
    <div className="flex min-h-dvh w-full flex-col items-center overflow-x-clip bg-[#eef6ef] font-['Figtree',system-ui,sans-serif] text-[#1f2a24]">
      {/* Header */}
      <header className="sticky top-0 z-50 flex w-full flex-none flex-col items-center justify-center border-b border-solid border-[#d6e6d9] bg-[#eef6ef] px-4 sm:px-8 lg:px-10">
        <div className="flex h-[72px] w-full max-w-[1200px] items-center gap-3 lg:gap-8">
          <Link
            to="/"
            aria-label="OSLearn Home"
            className="shrink-0 rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2fa866]"
          >
            <BrandLogo size="lg" tone="light" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            <Link
              to="/learn"
              className="rounded-full px-3.5 py-2 font-['Figtree',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#3d4a42] transition-colors hover:bg-white hover:text-[#1f2a24]"
            >
              Lessons
            </Link>
            <Link
              to="/practice"
              className="rounded-full px-3.5 py-2 font-['Figtree',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#3d4a42] transition-colors hover:bg-white hover:text-[#1f2a24]"
            >
              Practice
            </Link>
            <button
              type="button"
              onClick={() => scrollToId("features")}
              className="cursor-pointer rounded-full px-3.5 py-2 font-['Figtree',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#3d4a42] transition-colors hover:bg-white hover:text-[#1f2a24]"
            >
              Features
            </button>
            <Link
              to="/contributing"
              className="rounded-full px-3.5 py-2 font-['Figtree',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#3d4a42] transition-colors hover:bg-white hover:text-[#1f2a24]"
            >
              Contribute
            </Link>
          </nav>

          <div className="flex grow items-center justify-end gap-2 sm:gap-3">
            <Link
              to="/login"
              className="hidden px-2 font-['Figtree',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#1f2a24] hover:underline sm:inline-block"
            >
              Sign in
            </Link>

            <Link
              to="/register"
              className="flex h-10 flex-none items-center justify-center rounded-full bg-[#2fa866] px-4 font-['Figtree',system-ui,sans-serif] text-[14px] font-bold leading-[20px] text-[#0b2414] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35b871] hover:shadow-md sm:px-5 sm:text-[15px]"
            >
              Sign up
            </Link>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#c4dbc9] bg-white text-[#1f2a24] transition-colors hover:border-[#2fa866] lg:hidden"
            >
              {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Panel */}
        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="flex w-full max-w-[1200px] flex-col gap-1 border-t border-[#d6e6d9] pb-4 pt-3 lg:hidden"
          >
            <Link
              to="/learn"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#1f2a24] transition-colors hover:bg-white"
            >
              Lessons
            </Link>
            <Link
              to="/practice"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#1f2a24] transition-colors hover:bg-white"
            >
              Practice
            </Link>
            <button
              type="button"
              onClick={() => scrollToId("features")}
              className="flex w-full cursor-pointer items-center rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#1f2a24] transition-colors hover:bg-white"
            >
              Features
            </button>
            <Link
              to="/contributing"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#1f2a24] transition-colors hover:bg-white"
            >
              Contribute
            </Link>
            <button
              type="button"
              onClick={() => scrollToId("faq")}
              className="flex w-full cursor-pointer items-center rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#1f2a24] transition-colors hover:bg-white"
            >
              FAQ
            </button>
            <div className="mt-2 flex items-center gap-2 border-t border-[#d6e6d9] pt-3">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 flex-1 items-center justify-center rounded-full border-2 border-[#c4dbc9] bg-white text-[14px] font-bold text-[#1f2a24]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 flex-1 items-center justify-center rounded-full bg-[#2fa866] text-[14px] font-bold text-[#0b2414]"
              >
                Start reading
              </Link>
            </div>
          </nav>
        ) : null}
      </header>

      {/* Hero Section */}
      <section className="flex w-full flex-none flex-col items-center gap-6 px-4 pb-10 pt-5 sm:px-8 lg:gap-8 lg:px-10 lg:pb-12 lg:pt-6">
        <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 lg:flex-row lg:items-start lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full flex-col items-start gap-4 lg:sticky lg:top-[88px] lg:w-auto lg:min-w-0 lg:flex-1 lg:self-start lg:pt-2"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-solid border-[#d6e6d9] bg-white/90 px-3.5 py-1.5 font-['Figtree',system-ui,sans-serif] text-[13px] font-semibold text-[#1e7a47] shadow-xs">
              <Zap className="size-3.5 text-[#2fa866]" aria-hidden="true" />
              <span>Interactive Learning</span>
            </span>

            <h1 className="w-full font-['Gabarito',system-ui,sans-serif] text-[40px] font-bold leading-[1.04] tracking-[-0.025em] text-[#1f2a24] sm:text-[50px] lg:text-[56px]">
              How operating{" "}
              <span className="text-[#2fa866]">systems</span> work
            </h1>

            <p className="w-full max-w-[460px] font-['Figtree',system-ui,sans-serif] text-[16px] leading-[25px] text-[#3d4a42] lg:text-[17.5px] lg:leading-[27px]">
              Short lessons you read at your own pace, each with a diagram of
              the system at work, a few lines of real C and a quick check at the
              end.
            </p>

            <div className="flex w-full flex-col items-stretch gap-3 pt-1 sm:w-auto sm:flex-row sm:items-center">
              <Link
                to="/register"
                className="flex h-11 flex-none items-center justify-center gap-2 rounded-full bg-[#2fa866] px-6 font-['Figtree',system-ui,sans-serif] text-[15.5px] font-bold leading-[20px] text-[#0b2414] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35b871] hover:shadow-lg"
              >
                <Play className="size-[16px] fill-current" aria-hidden="true" />
                <span>Start reading</span>
              </Link>
              <Link
                to="/login"
                className="flex h-11 flex-none items-center justify-center gap-2 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-5 font-['Figtree',system-ui,sans-serif] text-[15.5px] font-bold leading-[20px] text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866]"
              >
                <Bookmark className="size-[17px]" aria-hidden="true" />
                <span>Save to library</span>
              </Link>
            </div>

            {/* Big Animated Nano Banana Cat Reader Mascot */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-1 flex w-full justify-center lg:justify-start"
            >
              <motion.img
                src="/hero-cat-reader.jpg"
                alt="OSLearn smiling black cat mascot reading an Operating Systems book"
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 4.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="w-full max-w-[300px] object-contain mix-blend-multiply select-none [mask-image:radial-gradient(ellipse_85%_85%_at_50%_50%,#000_65%,transparent_100%)] lg:max-w-[360px]"
              />
            </motion.div>
          </motion.div>

          {/* Interactive Lesson Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex w-full flex-none flex-col items-start lg:mr-0 lg:w-[620px] xl:mr-[-16px] xl:w-[660px]"
          >
            <div className="flex w-full flex-col items-start rounded-[24px] border border-solid border-[#d6e6d9] bg-white shadow-[0px_30px_60px_-24px_rgba(31,42,36,0.28)] transition-all duration-500 hover:-translate-y-1">
              <div className="flex w-full flex-col items-start border-b border-solid border-[#e6efe8]">
                <div className="flex w-full items-center gap-2.5 px-4 py-3.5 sm:gap-3 sm:px-5 lg:px-6">
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eef6ef] px-2.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[11.5px] font-medium leading-[18px] text-[#1e7a47] sm:text-[12.5px]">
                    Lesson 3.4
                  </span>
                  <span className="min-w-0 grow truncate font-['Figtree',system-ui,sans-serif] text-[14px] font-bold leading-[20px] text-[#1f2a24] sm:text-[15px]">
                    Processes &amp; CPU Scheduling
                  </span>
                  <span className="hidden shrink-0 whitespace-nowrap font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] font-medium leading-[18px] text-[#5b6b62] sm:inline">
                    8 min read
                  </span>
                </div>
                <div className="flex h-1 w-full flex-none items-start bg-[#e6efe8]">
                  <div className="h-1 w-[38%] flex-none rounded-r-full bg-[#2fa866]" />
                </div>
              </div>

              <div className="flex w-full flex-col items-start gap-5 px-5 pb-6 pt-5 lg:px-8 lg:pb-8 lg:pt-7">
                <h2 className="font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold leading-[30px] text-[#1f2a24] lg:text-[30px] lg:leading-[36px]">
                  Who gets the CPU next?
                </h2>
                <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:text-[17px] lg:leading-[28px]">
                  Round Robin gives every ready process the same slice of time,
                  called the quantum.
                </p>

                <div className="relative flex w-full flex-col items-start rounded-[12px] bg-[#fbe5a0] px-4 py-3">
                  <span className="font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[26px] text-[#1f2a24] lg:text-[17px] lg:leading-[28px]">
                    When its quantum runs out, a process goes to the back of the
                    queue and the next one runs.
                  </span>
                  <div className="absolute -top-[22px] right-2 rotate-[4deg] rounded-[12px] border border-solid border-[#e9d27a] bg-[#fff8dc] px-3 py-1.5 shadow-sm transition-transform duration-300 hover:rotate-0 lg:-right-[12px] lg:-top-[24px] xl:-right-[28px]">
                    <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium leading-[16px] text-[#5c4300]">
                      time slice = 4 ms
                    </span>
                  </div>
                </div>

                <pre className="w-full overflow-x-auto rounded-[12px] bg-[#f3f5f4] px-3.5 py-3 font-['DM_Mono','JetBrains_Mono',monospace] text-[11.5px] leading-[19px] text-[#1f2a24] sm:px-4 sm:text-[13px] sm:leading-[21px]">
                  <code>{`while (ready_queue) {
  run(p, QUANTUM); // 4 ms
  enqueue(p);      // back
  p = dequeue();
}`}</code>
                </pre>

                <div className="flex w-full flex-col items-start gap-2">
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <span className="font-['Figtree',system-ui,sans-serif] text-[15px] font-bold leading-[20px] text-[#1f2a24]">
                      Round Robin, quantum = 4 ms
                    </span>
                    <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium leading-[16px] text-[#5b6b62]">
                      ready queue: P2, P3
                    </span>
                  </div>

                  <div className="flex h-[132px] w-full flex-none items-end justify-end pb-[28px]">
                    <img
                      className="h-[106px] w-[248px] flex-none object-contain"
                      src={HERO_BLOBS_URL}
                      alt="Three colorful process blobs waiting in line for CPU time"
                    />
                  </div>

                  <div className="relative grid h-11 w-full flex-none grid-cols-5 items-stretch gap-1">
                    <div className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#2fa866] transition-transform duration-200 hover:-translate-y-0.5">
                      <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#0b2414]">
                        P1
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#ff7a59] transition-transform duration-200 hover:-translate-y-0.5">
                      <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2a24]">
                        P2
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#f6c744] transition-transform duration-200 hover:-translate-y-0.5">
                      <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2a24]">
                        P3
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#2fa866] ring-2 ring-[#1e7a47] transition-transform duration-200 hover:-translate-y-0.5">
                      <span className="truncate px-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-bold text-[#0b2414] sm:text-[13px]">
                        P1*
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#ff7a59] transition-transform duration-200 hover:-translate-y-0.5">
                      <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium text-[#1f2a24]">
                        P2
                      </span>
                    </div>

                    <div className="pointer-events-none absolute -top-[10px] left-[65%] z-0 h-[10px] w-[3px] rounded-full bg-[#1e7a47]" />
                    <div className="pointer-events-none absolute -bottom-[10px] left-[65%] z-0 h-[10px] w-[3px] rounded-full bg-[#1e7a47]" />
                    <div className="pointer-events-none absolute -top-[36px] left-[65%] z-10 -translate-x-1/2 rounded-full bg-[#2fa866] px-2.5 py-0.5 shadow-xs">
                      <span className="whitespace-nowrap font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium leading-[16px] text-[#0b2414]">
                        t = 13 ms
                      </span>
                    </div>
                  </div>

                  <div className="flex w-full items-center justify-between pt-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#5b6b62]">
                    <span>0</span>
                    <span>4</span>
                    <span>8</span>
                    <span>12</span>
                    <span>16</span>
                    <span>20 ms</span>
                  </div>
                </div>

                {/* Interactive Quick Check */}
                <div className="flex w-full flex-col items-start gap-3 border-t border-solid border-[#e6efe8] pt-5">
                  <span className="font-['Figtree',system-ui,sans-serif] text-[16px] font-bold leading-[22px] text-[#1f2a24]">
                    Quick check: which process runs at t = 13 ms?
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Which process runs at t = 13 ms?"
                    className="flex w-full flex-col items-stretch gap-2 sm:flex-row sm:items-center"
                  >
                    {(["P1", "P2", "P3"] as const).map((option) => {
                      const active = selectedQuiz === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedQuiz(option)}
                          className={cn(
                            "flex h-11 flex-1 cursor-pointer items-center gap-2.5 rounded-full border-2 border-solid px-4 transition-all duration-200",
                            active
                              ? "border-[#2fa866] bg-[#e3f4e9]"
                              : "border-[#d6e6d9] bg-white hover:border-[#2fa866]",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-4 flex-none items-center justify-center rounded-full border-2 border-solid bg-white",
                              active ? "border-[#1e7a47]" : "border-[#b5c9ba]",
                            )}
                          >
                            {active ? (
                              <span className="size-2 rounded-full bg-[#1e7a47]" />
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "font-['Figtree',system-ui,sans-serif] text-[15px] leading-[20px]",
                              active
                                ? "font-bold text-[#14532d]"
                                : "font-semibold text-[#1f2a24]",
                            )}
                          >
                            {option}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <span
                    aria-live="polite"
                    className={cn(
                      "font-['Figtree',system-ui,sans-serif] text-[14px] font-semibold leading-[20px]",
                      quizFeedback.ok ? "text-[#1e7a47]" : "text-[#b42318]",
                    )}
                  >
                    {quizFeedback.text}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Metadata Strip */}
        <div className="flex w-full max-w-[1200px] flex-col flex-wrap items-start gap-2 border-t border-solid border-[#d6e6d9] pt-5 sm:flex-row sm:items-center sm:gap-0 sm:pt-6">
          <span className="font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[22px] text-[#3d4a42] sm:pr-6">
            About 30 hours of reading
          </span>
          <span className="border-solid border-[#c4dbc9] font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[22px] text-[#3d4a42] sm:border-l sm:px-6">
            44 lessons, about 10 minutes each
          </span>
          <span className="border-solid border-[#c4dbc9] font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[22px] text-[#3d4a42] sm:border-l sm:px-6">
            Examples in plain C
          </span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="border-solid border-[#c4dbc9] font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[22px] text-[#3d4a42] hover:text-[#1e7a47] hover:underline sm:border-l sm:px-6"
          >
            Open source on GitHub
          </a>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="scroll-mt-24 flex w-full flex-none flex-col items-center px-4 py-12 sm:px-8 lg:px-10 lg:py-24"
      >
        <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 lg:gap-10">
          <div className="flex w-full max-w-[680px] flex-col items-start gap-3">
            <h2 className="w-full font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.01em] text-[#1f2a24] lg:text-[44px] lg:leading-[50px]">
              Made for reading at your own pace
            </h2>
            <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:text-[18px] lg:leading-[29px]">
              Open a lesson whenever you have ten minutes. Each one walks
              through a single idea, draws it out for you, and ends with a quick
              check so you know it landed.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-3">
            {/* Card 1: Read a short explanation */}
            <div className="group flex flex-col items-start gap-5 rounded-[24px] bg-white px-6 py-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-20px_rgba(31,42,36,0.22)] lg:px-7 lg:py-7">
              <div className="flex h-[132px] w-full flex-none items-end justify-center rounded-[16px] bg-[#eef6ef] pb-3 transition-colors duration-300 group-hover:bg-[#e3f4e9]">
                <svg className="h-[96px] w-[150px] overflow-visible" viewBox="0 0 150 96" aria-hidden="true">
                  <g className="feature-page">
                    <rect x="70" y="20" width="58" height="70" rx="6" fill="#ffffff" stroke="#1f2a24" strokeWidth="2.5" />
                    <path d="M80 36 L118 36" stroke="#c4dbc9" strokeWidth="3" strokeLinecap="round" />
                    <path d="M80 48 L118 48" stroke="#c4dbc9" strokeWidth="3" strokeLinecap="round" />
                    <path
                      className="feature-highlight"
                      d="M80 60 L106 60"
                      stroke="#f6c744"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </g>
                  <g className="feature-reader-blob">
                    <path d="M44 26c14 0 24 11 24 30 0 20-10 34-25 34S18 76 18 56c0-18 11-30 26-30" fill="#2fa866" />
                    <ellipse cx="48" cy="52" rx="2.6" ry="3.2" fill="#1f2a24" />
                    <ellipse cx="60" cy="52" rx="2.6" ry="3.2" fill="#1f2a24" />
                    <path d="M50 62q4 3 8 0" fill="none" stroke="#1f2a24" strokeWidth="2" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
              <div className="flex w-full flex-col items-start gap-1.5">
                <h3 className="font-['Gabarito',system-ui,sans-serif] text-[22px] font-bold leading-[28px] text-[#1f2a24]">
                  Read a short explanation
                </h3>
                <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42]">
                  Three or four short sections in plain English. New terms are
                  explained right where they show up, and you can highlight
                  anything you want to come back to.
                </p>
              </div>
            </div>

            {/* Card 2: Watch it happen */}
            <div className="group flex flex-col items-start gap-5 rounded-[24px] bg-white px-6 py-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-20px_rgba(31,42,36,0.22)] lg:px-7 lg:py-7">
              <div className="flex h-[132px] w-full flex-none items-end justify-center rounded-[16px] bg-[#eef6ef] pb-3 transition-colors duration-300 group-hover:bg-[#e3f4e9]">
                <svg className="h-[96px] w-[190px] overflow-visible" viewBox="0 0 190 96" aria-hidden="true">
                  <g className="feature-wave-1">
                    <path d="M38 14c12 0 20 9 20 25s-8 27-20 27-21-11-21-27c0-15 9-25 21-25" fill="#ff7a59" />
                    <ellipse cx="33" cy="36" rx="2.4" ry="3" fill="#1f2a24" />
                    <ellipse cx="44" cy="36" rx="2.4" ry="3" fill="#1f2a24" />
                  </g>
                  <g className="feature-wave-2">
                    <path d="M86 10c12 0 20 9 20 25s-8 27-20 27-21-11-21-27c0-15 9-25 21-25" fill="#2fa866" />
                    <ellipse cx="81" cy="32" rx="2.4" ry="3" fill="#1f2a24" />
                    <ellipse cx="92" cy="32" rx="2.4" ry="3" fill="#1f2a24" />
                    <path d="M82 42q4 3 8 0" fill="none" stroke="#1f2a24" strokeWidth="2" strokeLinecap="round" />
                  </g>
                  <g className="feature-wave-3">
                    <path d="M134 18c12 0 20 9 20 25s-8 25-20 25-21-9-21-25c0-15 9-25 21-25" fill="#f6c744" />
                    <ellipse cx="129" cy="40" rx="2.4" ry="3" fill="#1f2a24" />
                    <ellipse cx="140" cy="40" rx="2.4" ry="3" fill="#1f2a24" />
                  </g>
                  <rect x="10" y="76" width="52" height="12" rx="4" fill="#ff7a59" />
                  <rect x="66" y="76" width="52" height="12" rx="4" fill="#2fa866" />
                  <rect x="122" y="76" width="52" height="12" rx="4" fill="#f6c744" />
                  <rect
                    className="feature-cursor"
                    x="90"
                    y="70"
                    width="3"
                    height="24"
                    rx="1.5"
                    fill="#1e7a47"
                  />
                </svg>
              </div>
              <div className="flex w-full flex-col items-start gap-1.5">
                <h3 className="font-['Gabarito',system-ui,sans-serif] text-[22px] font-bold leading-[28px] text-[#1f2a24]">
                  Watch it happen
                </h3>
                <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42]">
                  Every idea comes with a diagram of the system at work: who has
                  the CPU, which page sits in which frame, which thread is stuck
                  waiting on a lock.
                </p>
              </div>
            </div>

            {/* Card 3: Check that it clicked */}
            <div className="group flex flex-col items-start gap-5 rounded-[24px] bg-white px-6 py-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-20px_rgba(31,42,36,0.22)] lg:px-7 lg:py-7">
              <div className="flex h-[132px] w-full flex-none items-end justify-center rounded-[16px] bg-[#eef6ef] pb-3 transition-colors duration-300 group-hover:bg-[#e3f4e9]">
                <svg className="h-[96px] w-[150px] overflow-visible" viewBox="0 0 150 96" aria-hidden="true">
                  <g className="feature-check-blob">
                    <path d="M52 22c15 0 25 11 25 31S67 88 51 88 26 74 26 54c0-19 11-32 26-32" fill="#f6c744" />
                    <ellipse cx="46" cy="50" rx="2.6" ry="3.2" fill="#1f2a24" />
                    <ellipse cx="59" cy="50" rx="2.6" ry="3.2" fill="#1f2a24" />
                    <path d="M48 60q5 4 10 0" fill="none" stroke="#1f2a24" strokeWidth="2" strokeLinecap="round" />
                  </g>
                  <g className="feature-check-box">
                    <rect x="92" y="34" width="40" height="40" rx="10" fill="#2fa866" />
                    <path
                      className="feature-check-mark"
                      d="m102 54 7 7 13-15"
                      fill="none"
                      stroke="#0b2414"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </div>
              <div className="flex w-full flex-col items-start gap-1.5">
                <h3 className="font-['Gabarito',system-ui,sans-serif] text-[22px] font-bold leading-[28px] text-[#1f2a24]">
                  Check that it clicked
                </h3>
                <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42]">
                  Each lesson ends with one question. If you miss it, you get a
                  hint and a pointer back to the part worth rereading.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Toggle Strip */}
          <div className="grid w-full grid-cols-1 gap-1 rounded-[24px] bg-white p-2 md:grid-cols-2 lg:p-3">
            {FEATURE_TOGGLES.map((item) => {
              const Icon = item.icon;
              const on = toggles[item.id] ?? true;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() =>
                    setToggles((prev) => ({ ...prev, [item.id]: !on }))
                  }
                  className="flex w-full cursor-pointer items-center gap-4 rounded-[16px] px-3 py-4 text-left transition-colors hover:bg-[#f3f9f4] lg:px-4"
                >
                  <div className="flex size-11 flex-none items-center justify-center rounded-full bg-[#e3f4e9]">
                    <Icon
                      className="size-5 text-[#1e7a47]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex min-w-0 grow flex-col items-start gap-0.5">
                    <span className="font-['Figtree',system-ui,sans-serif] text-[17px] font-bold leading-[24px] text-[#1f2a24]">
                      {item.title}
                    </span>
                    <span className="font-['Figtree',system-ui,sans-serif] text-[15px] leading-[22px] text-[#5b6b62]">
                      {item.description}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex h-[26px] w-11 flex-none items-center rounded-full px-[3px] transition-colors duration-200",
                      on ? "justify-end bg-[#2fa866]" : "justify-start bg-[#d6e6d9]",
                    )}
                  >
                    <div className="size-5 rounded-full bg-white shadow-xs" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curriculum Section */}
      <section
        id="curriculum"
        className="scroll-mt-24 flex w-full flex-none flex-col items-center px-4 pb-12 sm:px-8 lg:px-10 lg:pb-24"
      >
        <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 lg:gap-10">
          <div className="flex w-full flex-col items-start justify-between gap-5 lg:flex-row lg:items-end lg:gap-10">
            <div className="flex max-w-[680px] flex-col items-start gap-3">
              <h2 className="w-full font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.01em] text-[#1f2a24] lg:text-[44px] lg:leading-[50px]">
                What&apos;s inside
              </h2>
              <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:text-[18px] lg:leading-[29px]">
                Seven modules and 44 lessons, in the order we&apos;d suggest
                reading them. It starts with what happens when you run a program
                and ends with how a file actually lands on disk.
              </p>
            </div>
            <div className="flex flex-none items-center gap-2.5 rounded-full bg-white px-4 py-2">
              <div className="h-2.5 w-8 flex-none rounded-full bg-[#2fa866]" />
              <span className="font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium leading-[18px] text-[#3d4a42]">
                Reading time by module
              </span>
            </div>
          </div>

          <div className="flex w-full flex-col items-start overflow-hidden rounded-[24px] bg-white">
            {MODULES.map((mod, idx) => (
              <div
                key={mod.number}
                className={cn(
                  "flex w-full flex-col items-start gap-3 px-4 py-5 transition-colors hover:bg-[#f3f9f4] lg:flex-row lg:items-center lg:gap-10 lg:px-7",
                  idx < MODULES.length - 1 &&
                    "border-b border-solid border-[#e6efe8]",
                )}
              >
                <div className="flex w-full items-start gap-4 lg:min-w-0 lg:flex-1">
                  <div
                    className={cn(
                      "flex size-10 flex-none items-center justify-center rounded-full font-['DM_Mono','JetBrains_Mono',monospace] text-[15px] font-medium",
                      mod.number === 1
                        ? "bg-[#2fa866] text-[#0b2414]"
                        : "bg-[#e3f4e9] text-[#1e7a47]",
                    )}
                  >
                    {mod.number}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                        {mod.title}
                      </span>
                      {mod.badge ? (
                        <span className="rounded-full bg-[#fbe5a0] px-2.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium leading-[16px] text-[#1f2a24]">
                          {mod.badge}
                        </span>
                      ) : null}
                    </div>
                    <span className="font-['Figtree',system-ui,sans-serif] text-[15px] leading-[23px] text-[#5b6b62]">
                      {mod.description}
                    </span>
                  </div>
                </div>

                <div className="flex w-full flex-none items-center gap-4 lg:w-[380px]">
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e6efe8]">
                    <div
                      className="h-3 rounded-full bg-[#2fa866]"
                      style={{ width: `${mod.progress}%` }}
                    />
                  </div>
                  <span className="w-[124px] flex-none text-right font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium leading-[18px] text-[#3d4a42]">
                    {mod.meta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audience Section */}
      <section className="flex w-full flex-none flex-col items-center px-4 pb-12 sm:px-8 lg:px-10 lg:pb-24">
        <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 lg:flex-row lg:gap-16">
          <div className="flex w-full flex-none flex-col items-start gap-4 lg:w-[420px] lg:pt-2">
            <h2 className="w-full font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.01em] text-[#1f2a24] lg:text-[44px] lg:leading-[50px]">
              Who this course is for
            </h2>
            <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:text-[18px] lg:leading-[29px]">
              Mostly second- and third-year CS students. Plenty of working
              developers take it too, usually because they skipped OS in school
              and keep bumping into it at work.
            </p>
          </div>

          <div className="grid w-full flex-1 grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-5 rounded-[24px] bg-white px-5 py-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg lg:px-7 lg:py-7">
              <span className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                You&apos;ll be fine if you know
              </span>
              <div className="flex w-full flex-col items-start gap-4">
                {[
                  "C, or a language like it, including pointers",
                  "Basic data structures like queues and linked lists",
                  "How to compile and run a program from a terminal",
                ].map((item) => (
                  <div key={item} className="flex w-full items-start gap-3">
                    <span className="flex size-6 flex-none items-center justify-center rounded-full bg-[#2fa866]">
                      <Check
                        className="size-3.5 stroke-[2.6] text-[#0b2414]"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="flex-1 font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[24px] text-[#1f2a24]">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-start gap-5 rounded-[24px] border-2 border-solid border-[#d6e6d9] px-5 py-6 transition-colors hover:border-[#c4dbc9] lg:px-7 lg:py-7">
              <span className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                You don&apos;t need
              </span>
              <div className="flex w-full flex-col items-start gap-4">
                {[
                  "A computer architecture course",
                  "Any assembly language",
                  "Much Linux experience beyond the basics",
                ].map((item) => (
                  <div key={item} className="flex w-full items-start gap-3">
                    <span className="flex size-6 flex-none items-center justify-center rounded-full bg-[#dceadf]">
                      <Minus
                        className="size-3.5 stroke-[2.4] text-[#3d4a42]"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="flex-1 font-['Figtree',system-ui,sans-serif] text-[16px] font-medium leading-[24px] text-[#3d4a42]">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Open Source Section */}
      <section
        id="open-source"
        className="scroll-mt-24 flex w-full flex-none flex-col items-center bg-white px-4 py-12 sm:px-8 lg:px-10 lg:py-16"
      >
        <div className="w-full max-w-[1200px]">
          {/* Hero Split Row */}
          <div className="relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-12 h-[340px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(167,243,208,0.42)_0%,rgba(220,252,231,0.18)_48%,transparent_75%)] blur-2xl"
            />
            <div className="relative grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#eef6ef] px-3.5 py-1.5 font-['Figtree',system-ui,sans-serif] text-[13px] font-semibold text-[#1e7a47]">
                  <GithubIcon className="size-4" />
                  <span>Open Source Learning</span>
                </div>

                <h2 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[36px] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#1f2a24] sm:text-[48px]">
                  Build better learning,
                  <span className="block text-[#2fa866]">together.</span>
                </h2>

                <p className="mt-3.5 max-w-[440px] font-['Figtree',system-ui,sans-serif] text-[16px] leading-[1.55] text-[#42524a] sm:text-[17px]">
                  Help us improve OSLearn and make Operating Systems learning
                  accessible for everyone.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2fa866] px-6 font-['Figtree',system-ui,sans-serif] text-[14.5px] font-bold text-[#0b2414] hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35b871]"
                  >
                    <GithubIcon className="size-4" />
                    <span>Explore on GitHub</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                  <Link
                    to="/contributing"
                    className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-6 font-['Figtree',system-ui,sans-serif] text-[14.5px] font-semibold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] hover:text-[#2fa866]"
                  >
                    <BookOpen className="size-4" aria-hidden="true" />
                    <span>Contribution Guide</span>
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center lg:col-span-6 lg:justify-end">
                <img
                  src="/contribute-hero.jpg"
                  alt="OSLearn open-source mascot cat coding on a laptop"
                  loading="lazy"
                  className="w-full max-w-[380px] rounded-[24px] object-contain mix-blend-multiply select-none lg:max-w-[410px]"
                />
              </div>
            </div>
          </div>

          {/* Choose how to contribute — 4 cards */}
          <div className="mt-8">
            <h3 className="flex items-center gap-2.5 font-['Gabarito',system-ui,sans-serif] text-[19px] font-bold text-[#1f2a24]">
              <span
                aria-hidden="true"
                className="inline-block h-5 w-1 rounded-full bg-[#2fa866]"
              />
              <span>Choose how to contribute</span>
            </h3>

            <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Fix a mistake",
                  description: "Correct errors and improve content.",
                  Icon: Pencil,
                },
                {
                  title: "Improve diagrams",
                  description: "Make concepts visual and clear.",
                  Icon: Image,
                },
                {
                  title: "Translate lessons",
                  description: "Help learners in their language.",
                  Icon: Languages,
                },
                {
                  title: "Add new content",
                  description: "Introduce new OS topics.",
                  Icon: PlusCircle,
                },
              ].map(({ title, description, Icon }) => (
                <div
                  key={title}
                  className="flex min-h-[112px] items-start gap-3.5 rounded-[18px] border border-solid border-[#d6e6d9] bg-white p-4 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.18)] sm:p-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#eef6ef] text-[#2fa866]">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="block font-['Figtree',system-ui,sans-serif] text-[15px] font-bold leading-snug text-[#1f2a24]">
                      {title}
                    </span>
                    <span className="mt-1 block font-['Figtree',system-ui,sans-serif] text-[13px] leading-[1.45] text-[#5b6b62]">
                      {description}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 2-column Row: Repository Activity + Meet the Contributors */}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Repository Activity */}
            <div className="relative overflow-hidden rounded-[20px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.18)]">
              <div className="relative">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1e7a47] text-white">
                      <GithubIcon className="size-6" />
                    </span>
                    <div>
                      <h3 className="font-['Gabarito',system-ui,sans-serif] text-[19px] font-bold leading-tight text-[#1f2a24]">
                        Repository Activity
                      </h3>
                      <p className="font-['Figtree',system-ui,sans-serif] text-[12.5px] font-medium text-[#5b6b62]">
                        Latest updates from our GitHub repository
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void syncFromGitHub()}
                      disabled={isRefreshing}
                      aria-label="Refresh repository stats"
                      title="Refresh from GitHub"
                      className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-solid border-[#d6e6d9] bg-white text-[#5b6b62] transition-colors hover:border-[#2fa866] hover:text-[#1f2a24] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={cn("size-3.5", isRefreshing && "animate-spin")}
                      />
                    </button>
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-solid border-[#d6e6d9] bg-[#eef6ef] px-3.5 font-['Figtree',system-ui,sans-serif] text-[12.5px] font-bold text-[#1e7a47] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] hover:bg-[#e3f4e9]"
                    >
                      <span>View on GitHub</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>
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
                        {totalCommits.toLocaleString()}
                      </p>
                      <p className="mt-1 font-['Figtree',system-ui,sans-serif] text-[12.5px] font-medium text-[#5b6b62]">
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
                        {repoStats ? repoStats.stargazers_count.toLocaleString() : 1}
                      </p>
                      <p className="mt-1.5 font-['Figtree',system-ui,sans-serif] text-[12.5px] font-medium text-[#5b6b62]">
                        {(repoStats?.stargazers_count ?? 1) === 1 ? "Star" : "Stars"}
                      </p>
                    </a>

                    <a
                      href={`${GITHUB_URL}/fork`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <p className="inline-flex items-center gap-1 font-['Gabarito',system-ui,sans-serif] text-[24px] font-extrabold leading-none tabular-nums text-[#1f2a24]">
                        <GitFork className="size-4 text-[#1f2a24]" aria-hidden="true" />
                        {repoStats ? repoStats.forks_count.toLocaleString() : 0}
                      </p>
                      <p className="mt-1.5 font-['Figtree',system-ui,sans-serif] text-[12.5px] font-medium text-[#5b6b62]">
                        {(repoStats?.forks_count ?? 0) === 1 ? "Fork" : "Forks"}
                      </p>
                    </a>
                  </div>

                  {/* Branded Commit Trend Sparkline */}
                  <div className="relative flex flex-col items-end">
                    <span className="mb-1 rounded-full bg-[#eef6ef] px-2.5 py-0.5 font-['Figtree',system-ui,sans-serif] text-[11px] font-bold text-[#1e7a47] ring-1 ring-[#d6e6d9] tabular-nums">
                      {totalCommits.toLocaleString()} commits
                    </span>
                    <svg
                      viewBox="0 0 150 48"
                      className="h-12 w-[150px] overflow-visible"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="oslearn-spark-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2fa866" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#2fa866" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M2,38 Q22,34 38,24 T74,28 T112,15 T148,6 L148,46 L2,46 Z"
                        fill="url(#oslearn-spark-fill)"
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
                    <h4 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[15px] font-bold text-[#1f2a24]">
                      <History className="size-4 text-[#2fa866]" aria-hidden="true" />
                      <span>Recent Activity</span>
                    </h4>
                    <a
                      href={`${GITHUB_URL}/commits/main`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-['Figtree',system-ui,sans-serif] text-[12.5px] font-bold text-[#1e7a47] hover:underline"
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
                            <p className="truncate font-['Figtree',system-ui,sans-serif] text-[13px] font-bold text-[#1f2a24]">
                              {commit.message}
                            </p>
                            <p className="font-['Figtree',system-ui,sans-serif] text-[11.5px] text-[#5b6b62]">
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
                <h3 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[18px] font-bold text-[#1f2a24]">
                  <Users className="size-5 text-[#2fa866]" aria-hidden="true" />
                  <span>Meet the Contributors</span>
                </h3>
                <span className="rounded-full bg-[#eef6ef] px-2.5 py-0.5 font-['Figtree',system-ui,sans-serif] text-[12px] font-bold text-[#1e7a47] tabular-nums">
                  {contributors.length}
                </span>
              </div>

              <div className="mt-4 max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                {contributors.map((person) => {
                  const isOwner = person.login.toLowerCase() === "jeevananthamp12";
                  return (
                    <a
                      key={person.login}
                      href={person.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 rounded-[14px] p-1.5 transition-colors hover:bg-[#f6fbf7]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <img
                          src={person.avatar_url}
                          alt={`${person.login} GitHub avatar`}
                          width={44}
                          height={44}
                          loading="lazy"
                          className="size-11 shrink-0 rounded-full object-cover ring-1 ring-[#d6e6d9]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-['Gabarito',system-ui,sans-serif] text-[15.5px] font-bold text-[#1f2a24]">
                            {person.login}
                          </p>
                          <p className="font-['Figtree',system-ui,sans-serif] text-[12.5px] font-medium text-[#5b6b62]">
                            {isOwner
                              ? "Repository Owner"
                              : `${person.contributions} ${person.contributions === 1 ? "contribution" : "contributions"}`}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eef6ef] px-3 py-1 font-['Figtree',system-ui,sans-serif] text-[12px] font-semibold text-[#1e7a47]">
                        <Star className="size-3 fill-[#2fa866] text-[#2fa866]" aria-hidden="true" />
                        {isOwner ? "Maintainer" : "Contributor"}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="scroll-mt-24 flex w-full flex-none flex-col items-center px-4 py-12 sm:px-8 lg:px-10 lg:py-24"
      >
        <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 lg:flex-row lg:gap-16">
          <div className="flex w-full flex-none flex-col items-start gap-4 lg:w-[380px]">
            <h2 className="w-full font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.01em] text-[#1f2a24] lg:text-[44px] lg:leading-[50px]">
              Questions readers ask
            </h2>
            <p className="w-full font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:text-[18px] lg:leading-[29px]">
              Can&apos;t find what you&apos;re looking for? Our support team
              reads every message and usually replies within a day.
            </p>
            <a
              href={`${GITHUB_URL}/issues`}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 flex-none items-center justify-center gap-2 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-6 font-['Figtree',system-ui,sans-serif] text-[16px] font-bold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866]"
            >
              <Mail className="size-[18px]" aria-hidden="true" />
              <span>Contact support</span>
            </a>
          </div>

          <div className="flex w-full flex-1 flex-col items-start rounded-[24px] bg-white px-4 py-2 lg:px-7">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.question}
                  className={cn(
                    "w-full",
                    idx < FAQ_ITEMS.length - 1 &&
                      "border-b border-solid border-[#e6efe8]",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full cursor-pointer items-center gap-4 rounded-[12px] py-5 text-left transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2fa866]"
                  >
                    <span className="flex-1 font-['Figtree',system-ui,sans-serif] text-[17px] font-bold leading-[26px] text-[#1f2a24]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-5 shrink-0 text-[#5b6b62] transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <p className="w-full pb-6 pr-2 font-['Figtree',system-ui,sans-serif] text-[16px] leading-[26px] text-[#3d4a42] lg:pr-10">
                      {item.answer}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative flex w-full flex-none flex-col items-center overflow-hidden border-t border-solid border-[#d6e6d9] bg-white px-4 pb-10 pt-14 sm:px-8 lg:px-10 lg:pt-16">
        {/* Soft pastel mint wave accents (top-left & bottom) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full opacity-75"
        >
          <path
            d="M0,0 L1440,0 L1440,34 C1220,76 1060,12 860,42 C640,76 420,16 190,54 C110,68 48,58 0,48 Z"
            fill="#eef6ef"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full opacity-90"
        >
          <path
            d="M0,56 C220,18 430,86 690,58 C950,30 1190,82 1440,40 L1440,100 L0,100 Z"
            fill="#eef6ef"
          />
        </svg>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex w-full max-w-[1200px] flex-col gap-10 lg:gap-12"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
            {/* Left Brand Column */}
            <div className="flex max-w-[320px] flex-col items-start gap-4 lg:col-span-4">
              <BrandLogo size="lg" tone="light" />
              <p className="w-full font-['Figtree',system-ui,sans-serif] text-[15px] leading-[24px] text-[#3d4a42]">
                Short, friendly lessons on how operating systems work. Read at
                your own pace, see every idea drawn out, and check that it
                clicked.
              </p>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 rounded-full border-2 border-solid border-[#d6e6d9] bg-[#eef6ef] px-4 py-2 font-['Figtree',system-ui,sans-serif] text-[14px] font-bold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] hover:bg-[#e3f4e9] hover:shadow-sm"
              >
                <GithubIcon className="size-4" />
                <span>Star us on GitHub</span>
                <ArrowRight
                  className="size-3.5 text-[#1e7a47] transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>

            {/* Center Nano Banana Mascot Illustration */}
            <div className="flex justify-center lg:col-span-2">
              <motion.img
                src="/footer-mascot.jpg"
                alt="OSLearn smiling cat mascot coding on a laptop"
                loading="lazy"
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 4.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="w-full max-w-[165px] rounded-[20px] object-contain mix-blend-multiply select-none"
              />
            </div>

            {/* Right 3 Navigation Columns */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:col-span-6 lg:gap-x-8">
              {/* Read */}
              <div className="flex flex-col items-start gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#eef6ef] text-[#1e7a47]">
                    <BookOpen className="size-4" aria-hidden="true" />
                  </span>
                  <span className="font-['Gabarito',system-ui,sans-serif] text-[15.5px] font-bold leading-[20px] text-[#1f2a24]">
                    Read
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => scrollToId("curriculum")}
                  className="group inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Browse topics</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
                <Link
                  to="/login"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>My library</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToId("features")}
                  className="group inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>How reading works</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("curriculum")}
                  className="group inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>What&apos;s inside</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
              </div>

              {/* Open source */}
              <div className="flex flex-col items-start gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#eef6ef] text-[#1e7a47]">
                    <Code2 className="size-4" aria-hidden="true" />
                  </span>
                  <span className="font-['Gabarito',system-ui,sans-serif] text-[15.5px] font-bold leading-[20px] text-[#1f2a24]">
                    Open source
                  </span>
                </div>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>GitHub repository</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <Link
                  to="/contributing"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Contributing guide</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </Link>
                <a
                  href={`${GITHUB_URL}/issues`}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Good first issues</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <a
                  href={`${GITHUB_URL}/blob/main/CODE_OF_CONDUCT.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Code of conduct</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </a>
              </div>

              {/* OSLearn */}
              <div className="flex flex-col items-start gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#eef6ef] text-[#1e7a47]">
                    <Info className="size-4" aria-hidden="true" />
                  </span>
                  <span className="font-['Gabarito',system-ui,sans-serif] text-[15.5px] font-bold leading-[20px] text-[#1f2a24]">
                    OSLearn
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => scrollToId("features")}
                  className="group inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>About us</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("faq")}
                  className="group inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Help center</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
                <a
                  href={`${GITHUB_URL}/issues`}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Contact</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <Link
                  to="/register"
                  className="group inline-flex items-center gap-1 whitespace-nowrap text-left font-['Figtree',system-ui,sans-serif] text-[14.5px] text-[#3d4a42] transition-colors hover:text-[#1e7a47]"
                >
                  <span>Get started</span>
                  <ChevronRight className="size-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex w-full flex-col items-start justify-between gap-3 border-t border-solid border-[#d6e6d9]/80 pt-6 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-['Figtree',system-ui,sans-serif] text-[14px] text-[#5b6b62]">
              <span>© 2026 OSLearn</span>
              <span aria-hidden="true" className="h-3.5 w-px bg-[#d6e6d9]" />
              <Link to="/privacy" className="transition-colors hover:text-[#1f2a24]">
                Privacy
              </Link>
              <span aria-hidden="true" className="h-3.5 w-px bg-[#d6e6d9]" />
              <Link to="/cookies" className="transition-colors hover:text-[#1f2a24]">
                Cookies
              </Link>
            </div>
            <div className="flex items-center gap-2.5">
              <svg className="h-[18px] w-[58px] flex-none" viewBox="0 0 58 18" aria-hidden="true">
                <path d="M9 2c4.4 0 7.3 3.1 7.3 7.6S13.2 17 8.9 17s-7.3-2.8-7.3-7.2S4.6 2 9 2" fill="#2fa866" />
                <ellipse cx="6.9" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
                <ellipse cx="11.1" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
                <path d="M29 2c4.4 0 7.3 3.1 7.3 7.6S33.2 17 28.9 17s-7.3-2.8-7.3-7.2S24.6 2 29 2" fill="#ff7a59" />
                <ellipse cx="26.9" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
                <ellipse cx="31.1" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
                <path d="M49 2c4.4 0 7.3 3.1 7.3 7.6S53.2 17 48.9 17s-7.3-2.8-7.3-7.2S44.6 2 49 2" fill="#f6c744" />
                <ellipse cx="46.9" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
                <ellipse cx="51.1" cy="9.4" rx="1.1" ry="1.1" fill="#1f2a24" />
              </svg>
              <span className="font-['Figtree',system-ui,sans-serif] text-[14px] text-[#5b6b62]">
                Made for anyone who has ever got lost in a page table.
              </span>
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.18, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex text-[#2fa866]"
              >
                <Heart className="size-4" />
              </motion.span>
            </div>
          </div>
        </motion.div>
      </footer>
    </div>
  );
}
