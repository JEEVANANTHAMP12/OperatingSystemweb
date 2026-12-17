import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowUpRight, BookOpen, Star, Users } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";
import { SectionHeading } from "@/components/landing/section-heading";

const GITHUB_REPO = "JEEVANANTHAMP12/OperatingSystemweb";
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
const CONTRIBUTORS_API = `https://api.github.com/repos/${GITHUB_REPO}/contributors?per_page=12`;
const CONTRIBUTING_URL = `${GITHUB_URL}/blob/main/CONTRIBUTING.md`;

/** Same easing curve the site's CSS entrance animations use. */
const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type Contributor = {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
};

/** Shown when the GitHub API is unreachable or rate-limited. */
const FALLBACK_CONTRIBUTORS: Contributor[] = [
  {
    login: "JEEVANANTHAMP12",
    avatar_url: "https://github.com/JEEVANANTHAMP12.png",
    html_url: "https://github.com/JEEVANANTHAMP12",
    contributions: 0,
  },
  {
    login: "KRISHNAKUMARP20",
    avatar_url: "https://github.com/KRISHNAKUMARP20.png",
    html_url: "https://github.com/KRISHNAKUMARP20",
    contributions: 0,
  },
];

function isContributor(value: unknown): value is Omit<Contributor, "contributions"> {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Contributor>;
  return (
    typeof candidate.login === "string" &&
    typeof candidate.avatar_url === "string" &&
    typeof candidate.html_url === "string"
  );
}

const CALLOUT_CONTAINER = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const CALLOUT_ITEM = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export function Contributors() {
  const [contributors, setContributors] = useState<Contributor[]>(FALLBACK_CONTRIBUTORS);
  const [isLive, setIsLive] = useState(false);
  const [activeLogin, setActiveLogin] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(CONTRIBUTORS_API, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((response) =>
        response.ok
          ? response.json()
          : Promise.reject(new Error(`GitHub responded with ${response.status}`)),
      )
      .then((data: unknown) => {
        if (!Array.isArray(data)) return;
        const parsed = data.filter(isContributor).slice(0, 12).map((entry) => {
          const raw = entry as Partial<Contributor>;
          return {
            ...entry,
            contributions: typeof raw.contributions === "number" ? raw.contributions : 0,
          };
        });
        if (parsed.length === 0) return;
        setContributors(parsed);
        setIsLive(true);
      })
      .catch(() => {
        // Rate-limited or offline — the fallback list keeps the section useful.
      });

    return () => controller.abort();
  }, []);

  const totalContributions = contributors.reduce(
    (sum, contributor) => sum + contributor.contributions,
    0,
  );

  const clearActive = (login: string) =>
    setActiveLogin((current) => (current === login ? null : current));

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="contributors"
        className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <SectionHeading
            eyebrow="Open Source"
            title="Built by the community."
            description="OS.learn is free forever because contributors like you keep it growing — every lesson, diagram, and fix lands through pull requests."
          />
        </motion.div>

        <div className="mt-10 grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
          {/* Contributor wall */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: EASE }}
            className="rounded-[28px] border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-6 sm:p-8 lg:col-span-7"
          >
            <div className="rounded-[22px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--landing-ink)]">
                  <GithubIcon className="size-4 text-[var(--landing-blue)]" />
                  {GITHUB_REPO}
                </span>
                <span
                  className={
                    isLive
                      ? "rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                      : "rounded-full bg-[var(--landing-blue-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--landing-blue-ink)]"
                  }
                >
                  {isLive ? "Live from GitHub" : "Community roster"}
                </span>
              </div>

              {/* Avatars pop in one by one when the card scrolls into view */}
              <div className="mt-5 flex flex-wrap gap-3.5">
                {contributors.map((contributor, index) => {
                  const isActive = activeLogin === contributor.login;
                  return (
                    <a
                      key={contributor.login}
                      href={contributor.html_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${contributor.login} on GitHub`}
                      className="relative inline-flex rounded-full outline-none"
                      onMouseEnter={() => setActiveLogin(contributor.login)}
                      onMouseLeave={() => clearActive(contributor.login)}
                      onFocus={() => setActiveLogin(contributor.login)}
                      onBlur={() => clearActive(contributor.login)}
                    >
                      <motion.img
                        src={contributor.avatar_url}
                        alt={`${contributor.login} on GitHub`}
                        loading="lazy"
                        initial={{ opacity: 0, scale: 0.4, y: 14 }}
                        whileInView={{ opacity: 1, scale: 1, y: 0 }}
                        whileHover={{ scale: 1.16, y: -5 }}
                        viewport={{ once: true, amount: 0.5 }}
                        transition={{
                          delay: 0.2 + index * 0.06,
                          type: "spring",
                          stiffness: 280,
                          damping: 18,
                        }}
                        className="size-11 cursor-pointer rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)] object-cover shadow-xs"
                      />

                      {/* Hover/focus tooltip — GitHub handle only */}
                      <span className="pointer-events-none absolute inset-x-0 -top-9 z-10 flex justify-center">
                        <AnimatePresence>
                          {isActive ? (
                            <motion.span
                              key="tooltip"
                              initial={{ opacity: 0, y: 7, scale: 0.88 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 5, scale: 0.92 }}
                              transition={{ duration: 0.18, ease: EASE }}
                              className="whitespace-nowrap rounded-lg bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
                            >
                              {contributor.login}
                            </motion.span>
                          ) : null}
                        </AnimatePresence>
                      </span>
                    </a>
                  );
                })}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.55 }}
                className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--landing-border)] pt-4 text-xs text-[var(--landing-muted)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5 text-[var(--landing-blue)]" />
                  {contributors.length} contributors
                </span>
                {isLive && totalContributions > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="size-3.5 text-amber-500" />
                    {totalContributions} contributions
                  </span>
                ) : null}
              </motion.div>
            </div>
          </motion.div>

          {/* How to contribute callout — staggered entrance */}
          <motion.div
            variants={CALLOUT_CONTAINER}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            className="lg:col-span-5"
          >
            <motion.span
              variants={CALLOUT_ITEM}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--landing-blue-soft)] px-3 py-1 text-[11px] font-semibold tracking-wider text-[var(--landing-blue-ink)] uppercase"
            >
              <BookOpen className="size-3" />
              How to Contribute
            </motion.span>
            <motion.h3
              variants={CALLOUT_ITEM}
              className="landing-display mt-4 text-3xl font-medium tracking-[-0.025em] text-[var(--landing-ink)] sm:text-[34px] sm:leading-[1.16]"
            >
              Your name could be on this wall.
            </motion.h3>
            <motion.p
              variants={CALLOUT_ITEM}
              className="mt-4 text-[15px] leading-relaxed text-[var(--landing-muted)]"
            >
              Fork the repo, pick a{" "}
              <code className="rounded bg-[var(--landing-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--landing-blue-ink)]">
                good first issue
              </code>
              , and open a pull request. Fixing a typo counts just as much as
              writing a new module — first-time contributors are genuinely welcome.
            </motion.p>

            <motion.div
              variants={CALLOUT_ITEM}
              className="mt-6 flex flex-wrap gap-3"
            >
              <motion.a
                href={CONTRIBUTING_URL}
                target="_blank"
                rel="noreferrer"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--landing-btn-bg)] px-6 text-[14px] font-medium text-[var(--landing-btn-fg)] shadow-sm"
              >
                <span>Read the Contributing Guide</span>
                <ArrowUpRight className="size-4" />
              </motion.a>
              <motion.a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)] px-6 text-[14px] font-medium text-[var(--landing-ink)] shadow-xs"
              >
                <GithubIcon className="size-4 text-[var(--landing-blue)]" />
                <span>Star on GitHub</span>
              </motion.a>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
