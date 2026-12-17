import { Link } from "react-router-dom";
import { Cpu } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";

const GITHUB_URL = "https://github.com/JEEVANANTHAMP12/OperatingSystemweb";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--landing-border)] bg-[var(--landing-bg)] py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--landing-surface)] text-[var(--landing-blue-ink)]">
            <Cpu className="size-4" />
          </span>
          <span className="landing-display text-[15px] font-medium text-[var(--landing-ink)]">
            OS.learn
          </span>
          <span className="text-xs text-[var(--landing-muted)]">
            &middot; Interactive OS Course
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--landing-muted)]"
        >
          <a
            href="#overview"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            Overview
          </a>
          <a
            href="#features"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            Features
          </a>
          <a
            href="#curriculum"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            Curriculum
          </a>
          <a
            href="#contributors"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            Contribute
          </a>
          <a
            href="#faq"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            FAQ
          </a>
          <Link
            to="/learn"
            className="whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            Lessons
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[var(--landing-ink)]"
          >
            <GithubIcon className="size-3.5" />
            <span>GitHub</span>
          </a>
        </nav>

        <p className="shrink-0 whitespace-nowrap text-xs text-[var(--landing-muted)]">
          10 Modules &bull; 39 Lessons &bull; Free Forever
        </p>
      </div>
    </footer>
  );
}
