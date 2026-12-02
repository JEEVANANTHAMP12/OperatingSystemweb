import Link from "next/link";
import { Cpu } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Cpu className="size-4" />
            </span>
            OS.learn
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            A free, code-first operating systems course. Built for curious developers
            who want to understand what the kernel actually does.
          </p>
          <a
            href="https://github.com/JEEVANANTHAMP12/OS"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <GithubIcon className="size-4" />
            View the source
          </a>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Learn
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/learn" className="text-muted-foreground hover:text-foreground">
                All lessons
              </Link>
            </li>
            <li>
              <Link
                href="/learn/processes-threads-and-the-scheduler"
                className="text-muted-foreground hover:text-foreground"
              >
                Process scheduling
              </Link>
            </li>
            <li>
              <Link
                href="/learn/memory-management-and-paging"
                className="text-muted-foreground hover:text-foreground"
              >
                Virtual memory
              </Link>
            </li>
            <li>
              <Link
                href="/learn/file-systems-inodes-directories-and-journals"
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
              <Link href="/register" className="text-muted-foreground hover:text-foreground">
                Create free account
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-muted-foreground hover:text-foreground">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS Learn. Free forever.</p>
          <p>Made for people who ask “but how does it actually work?”</p>
        </div>
      </div>
    </footer>
  );
}
