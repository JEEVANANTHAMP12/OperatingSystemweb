import { Link } from "react-router-dom";
import { Cpu } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Cpu className="size-4" />
            </span>
            OS.learn
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            A free, code-first operating systems course. Built for curious developers
            who want to understand what the kernel actually does.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Learn
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/learn" className="text-muted-foreground hover:text-foreground">
                All lessons
              </Link>
            </li>
            <li>
              <Link
                to="/curriculum"
                className="text-muted-foreground hover:text-foreground"
              >
                Curriculum
              </Link>
            </li>
            <li>
              <Link
                to="/learn/intro-to-cpu-scheduling"
                className="text-muted-foreground hover:text-foreground"
              >
                Process scheduling
              </Link>
            </li>
            <li>
              <Link
                to="/learn/intro-to-virtual-memory"
                className="text-muted-foreground hover:text-foreground"
              >
                Virtual memory
              </Link>
            </li>
            <li>
              <Link
                to="/learn/file-concepts"
                className="text-muted-foreground hover:text-foreground"
              >
                File systems
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Account
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/register" className="text-muted-foreground hover:text-foreground">
                Create free account
              </Link>
            </li>
            <li>
              <Link to="/login" className="text-muted-foreground hover:text-foreground">
                Sign in
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="text-muted-foreground hover:text-foreground">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS Learn. Free forever.</p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <GithubIcon className="size-3.5" />
              Source
            </a>
            <p className="hidden sm:block">
              Made for people who ask “but how does it actually work?”
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
