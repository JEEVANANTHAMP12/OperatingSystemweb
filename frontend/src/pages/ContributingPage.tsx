import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  GitPullRequest,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { Link } from "react-router-dom";

const GITHUB_URL = "https://github.com/JEEVANANTHAMP12/OperatingSystemweb";

const WAYS_TO_CONTRIBUTE = [
  {
    area: "🐛 Report a bug",
    how: "Open a Bug Report with reproduction steps, environment details, and console/network output.",
    href: `${GITHUB_URL}/issues/new?template=bug_report.md`,
  },
  {
    area: "✨ Propose a feature",
    how: "Open a Feature Request describing what you plan to add before starting a large PR.",
    href: `${GITHUB_URL}/issues/new?template=feature_request.md`,
  },
  {
    area: "📚 Curriculum lessons",
    how: "Add or edit .mdx files under frontend/content/lessons/.",
    href: `${GITHUB_URL}/tree/main/frontend/content/lessons`,
  },
  {
    area: "🎨 UI / UX & landing polish",
    how: "Update components in frontend/components/ or frontend/src/.",
    href: `${GITHUB_URL}/tree/main/frontend/src`,
  },
  {
    area: "🛠️ Backend API & tests",
    how: "Contribute routes, services, or tests in backend/src/ and backend/tests/.",
    href: `${GITHUB_URL}/tree/main/backend`,
  },
  {
    area: "📖 Documentation",
    how: "Improve CONTRIBUTING.md, README.md, or files in docs/.",
    href: `${GITHUB_URL}/tree/main/docs`,
  },
];

const FRONTMATTER_FIELDS = [
  { field: "title", required: "Yes", notes: "Display title (prefixed with <module>.<order>)" },
  { field: "slug", required: "Yes", notes: "Unique across all lessons; matches the filename slug" },
  { field: "module", required: "Yes", notes: "One of the canonical module slugs in curriculum.json" },
  { field: "order", required: "Yes", notes: "1-based position inside the module" },
  { field: "duration", required: "Yes", notes: 'Estimated reading time (e.g. "12 min")' },
  { field: "level", required: "Yes", notes: "Beginner, Intermediate, or Advanced" },
  { field: "description", required: "Yes", notes: "Concise summary displayed in curriculum previews" },
];

const TOC_ITEMS = [
  { id: "ways", label: "Ways to contribute" },
  { id: "setup", label: "Local setup" },
  { id: "layout", label: "Repo layout" },
  { id: "lessons", label: "Authoring lessons" },
  { id: "workflow", label: "Branches & PRs" },
  { id: "verify", label: "Pre-PR checks" },
  { id: "standards", label: "Code standards" },
  { id: "security", label: "Bugs & security" },
];

function BrandLogo() {
  return (
    <span className="blob-logo inline-flex flex-none items-end gap-0.5">
      <svg
        className="blob-logo-mark h-[34px] w-[30px] flex-none"
        viewBox="0 0 32 36"
        aria-hidden="true"
      >
        <path
          className="blob-logo-body"
          d="M16 3.2c7.6 0 12.6 5.4 12.6 13 0 8.1-5.3 13.1-12.9 13.1S3.4 24.2 3.4 16.6 8.6 3.2 16 3.2"
          fill="#2fa866"
        />
        <ellipse className="blob-logo-eye" cx="12.2" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
        <ellipse className="blob-logo-eye" cx="19.8" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
        <path
          className="blob-logo-smile"
          d="M13.4 21.2q2.6 2 5.2 0"
          fill="none"
          stroke="#1f2a24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect className="blob-logo-underline" x="5" y="32" width="22" height="3.2" rx="1.6" fill="#1f2a24" />
      </svg>
      <span className="blob-logo-text pb-[4px] font-['Gabarito',system-ui,sans-serif] text-[25px] font-bold leading-[28px] tracking-[-0.01em] text-[#1f2a24]">
        SLearn
      </span>
    </span>
  );
}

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
  return (
    <div className="flex min-h-dvh flex-col bg-[#eef6ef] font-['Figtree',system-ui,sans-serif] text-[#1f2a24]">
      <header className="sticky top-0 z-40 border-b border-solid border-[#d6e6d9] bg-[#eef6ef]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="OSLearn Home"
            className="rounded-[12px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2fa866]"
          >
            <BrandLogo />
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

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-10 sm:px-6 sm:py-14">
        {/* Intro Card */}
        <section className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.16)] sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e3f4e9] px-3.5 py-1.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium text-[#1e7a47]">
            <GitPullRequest className="size-3.5" aria-hidden="true" />
            <span>Contributing Guide</span>
          </div>

          <h1 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.02em] text-[#1f2a24] sm:text-[44px] sm:leading-[50px]">
            Contributing to OS.learn
          </h1>
          <p className="mt-3 max-w-[65ch] text-[16px] leading-[27px] text-[#3d4a42] sm:text-[17px]">
            Thank you for helping make <strong>OS.learn</strong> better — whether
            you are fixing a typo in a kernel lesson, adding a diagram, polishing
            UI components, or hardening the API.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[14px] border border-solid border-[#f5d98b] bg-[#fff4d6] px-4 py-3 text-[14px] leading-[21px] text-[#6b4700]">
              <strong>Important:</strong> By participating in this repository, you
              agree to abide by our{" "}
              <a
                href={`${GITHUB_URL}/blob/main/CODE_OF_CONDUCT.md`}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline underline-offset-2"
              >
                Code of Conduct
              </a>
              .
            </div>
            <div className="rounded-[14px] border border-solid border-[#cdeeb0] bg-[#eefbe3] px-4 py-3 text-[14px] leading-[21px] text-[#1e5000]">
              <strong>Tip:</strong> New to the codebase? Check{" "}
              <a
                href={`${GITHUB_URL}/blob/main/docs/ARCHITECTURE.md`}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline underline-offset-2"
              >
                docs/ARCHITECTURE.md
              </a>{" "}
              and{" "}
              <a
                href={`${GITHUB_URL}/blob/main/docs/DESIGN.md`}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline underline-offset-2"
              >
                docs/DESIGN.md
              </a>
              .
            </div>
          </div>

          {/* Quick Jump Pills */}
          <nav
            aria-label="Table of contents"
            className="mt-6 flex flex-wrap gap-2 border-t border-solid border-[#e6efe8] pt-5"
          >
            {TOC_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full border border-solid border-[#d6e6d9] bg-[#f6fbf7] px-3.5 py-1.5 text-[13px] font-semibold text-[#3d4a42] transition-colors hover:border-[#2fa866] hover:bg-[#e3f4e9] hover:text-[#1e7a47]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </section>

        {/* Ways to Contribute */}
        <section
          id="ways"
          className="scroll-mt-24 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            Ways to contribute
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {WAYS_TO_CONTRIBUTE.map((item) => (
              <a
                key={item.area}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col gap-1 rounded-[16px] bg-[#f6fbf7] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#e3f4e9]"
              >
                <span className="text-[15px] font-bold text-[#1f2a24]">
                  {item.area}
                </span>
                <span className="text-[13.5px] leading-[20px] text-[#5b6b62]">
                  {item.how}
                </span>
              </a>
            ))}
          </div>
          <p className="mt-4 rounded-[12px] bg-[#f6fbf7] px-4 py-3 text-[13.5px] text-[#3d4a42]">
            Looking for a starter task? Check open issues tagged{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1e7a47]">
              good first issue
            </code>
            , or open an issue describing what you plan to work on first.
          </p>
        </section>

        {/* Local Setup */}
        <section
          id="setup"
          className="scroll-mt-24 space-y-5 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            <Terminal className="size-5 text-[#2fa866]" aria-hidden="true" />
            <span>Local setup</span>
          </h2>

          <div className="overflow-x-auto rounded-[16px] border border-solid border-[#d6e6d9]">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-solid border-[#d6e6d9] bg-[#f6fbf7] font-['DM_Mono','JetBrains_Mono',monospace] text-[11px] uppercase tracking-wider text-[#5b6b62]">
                <tr>
                  <th className="px-4 py-3">Requirement</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6efe8]">
                <tr>
                  <td className="px-4 py-3 font-semibold">Node.js 22+</td>
                  <td className="px-4 py-3 text-[#3d4a42]">Match .nvmrc (nvm use)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">npm 10+</td>
                  <td className="px-4 py-3 text-[#3d4a42]">Included with Node 22</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">Supabase (optional)</td>
                  <td className="px-4 py-3 text-[#3d4a42]">
                    Only needed for auth, saved progress, certificates, email OTP, or admin routes
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[14.5px] font-semibold">
                1. Fork, clone, and install dependencies
              </p>
              <CodeBlock
                label="bash"
                code={`git clone https://github.com/<your-username>/OperatingSystemweb.git
cd OperatingSystemweb
git remote add upstream https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
npm install`}
              />
            </div>

            <div>
              <p className="mb-2 text-[14.5px] font-semibold">
                2. Configure environment files
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <CodeBlock
                  label="macOS / Linux / Git Bash"
                  code={`cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env`}
                />
                <CodeBlock
                  label="Windows PowerShell"
                  code={`Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env`}
                />
              </div>
              <p className="mt-2.5 rounded-[12px] bg-[#eefbe3] px-4 py-2.5 text-[13.5px] text-[#1e5000]">
                Working only on UI, landing sections, or Markdown lessons? You can
                leave Supabase credentials blank — the backend still boots in local
                content mode.
              </p>
            </div>

            <div>
              <p className="mb-2 text-[14.5px] font-semibold">
                3. Start both dev servers
              </p>
              <CodeBlock label="bash" code="npm run dev" />
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  { name: "Frontend (Vite)", url: "http://localhost:3000" },
                  { name: "Backend API (Express)", url: "http://localhost:3001" },
                  { name: "Health check", url: "http://localhost:3001/api/health" },
                ].map((svc) => (
                  <div
                    key={svc.name}
                    className="rounded-[12px] bg-[#f6fbf7] px-3.5 py-2.5"
                  >
                    <p className="text-[12px] font-semibold text-[#5b6b62]">
                      {svc.name}
                    </p>
                    <p className="truncate font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] text-[#1f2a24]">
                      {svc.url}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Repository Layout */}
        <section
          id="layout"
          className="scroll-mt-24 space-y-4 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            Repository layout
          </h2>
          <CodeBlock
            label="structure"
            code={`.
├── frontend/
│   ├── content/
│   │   ├── lessons/            # Bundled MDX lessons (discovered at build time)
│   │   └── curriculum.json     # Canonical modules metadata
│   ├── public/videos/          # Local lesson walkthrough MP4/poster/VTT assets
│   ├── components/
│   │   ├── ui/                 # @base-ui/react + shadcn primitives
│   │   └── auth/               # Auth form helpers
│   ├── src/
│   │   ├── components/         # AdminOnlyLayout, ProtectedLayout, diagrams, landing
│   │   ├── pages/              # Home, Learn, Login, Register, Privacy, Cookies, Admin
│   │   └── globals.css         # Global palette tokens, fonts, keyframes
│   ├── lib/                    # API client, AuthContext, XP helpers, lesson helpers
│   └── scripts/seed.mjs        # Seeds lessons into Supabase
├── backend/
│   ├── src/                    # Express app, routes, middleware, services
│   └── tests/                  # Node test runner suite
├── docs/                       # ARCHITECTURE.md, DESIGN.md, ADMIN_DESIGN.md
└── .github/                    # CI workflow, PR template, and issue templates`}
          />
        </section>

        {/* Authoring Lessons */}
        <section
          id="lessons"
          className="scroll-mt-24 space-y-4 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            <BookOpen className="size-5 text-[#2fa866]" aria-hidden="true" />
            <span>Authoring lessons &amp; diagrams</span>
          </h2>
          <p className="text-[15px] leading-[25px] text-[#3d4a42]">
            Lessons live in{" "}
            <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px]">
              frontend/content/lessons/
            </code>{" "}
            and follow the{" "}
            <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px]">
              MM-LL-kebab-slug.mdx
            </code>{" "}
            naming convention (e.g.{" "}
            <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px]">
              06-03-paging.mdx
            </code>{" "}
            &rarr; route <code>/learn/paging</code>).
          </p>

          <CodeBlock
            label="frontmatter"
            code={`---
title: "6.3 Paging"
slug: "paging"
module: "memory-management"
order: 3
duration: "14 min"
level: "Beginner"
description: "Page tables, address translation, and how the CPU walks them in hardware."
---`}
          />

          <div className="overflow-x-auto rounded-[16px] border border-solid border-[#d6e6d9]">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-solid border-[#d6e6d9] bg-[#f6fbf7] font-['DM_Mono','JetBrains_Mono',monospace] text-[11px] uppercase tracking-wider text-[#5b6b62]">
                <tr>
                  <th className="px-4 py-3">Field</th>
                  <th className="px-4 py-3">Required</th>
                  <th className="px-4 py-3">Expected values</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6efe8]">
                {FRONTMATTER_FIELDS.map((row) => (
                  <tr key={row.field}>
                    <td className="px-4 py-2.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] font-medium">
                      {row.field}
                    </td>
                    <td className="px-4 py-2.5 text-[#1e7a47] font-semibold">
                      {row.required}
                    </td>
                    <td className="px-4 py-2.5 text-[#3d4a42]">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="list-disc space-y-1.5 pl-5 text-[14.5px] leading-[24px] text-[#3d4a42]">
            <li>
              <strong>Interactive SVG diagrams:</strong> Add complex visuals in{" "}
              <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px]">
                LessonDiagram.tsx
              </code>{" "}
              and map them in{" "}
              <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px]">
                frontend/lib/lesson.ts
              </code>
              .
            </li>
            <li>
              <strong>Code examples:</strong> Prefer realistic C, POSIX CLI, or
              pseudo-kernel examples with clear explanations.
            </li>
            <li>
              <strong>Videos:</strong> Standard YouTube links render automatically
              as privacy-enhanced 16:9 embeds.
            </li>
            <li>
              If curriculum metadata changes in Supabase, run{" "}
              <code className="rounded bg-[#f6fbf7] px-1.5 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px]">
                npm run db:seed
              </code>
              .
            </li>
          </ul>
        </section>

        {/* Branches, Commits & PRs */}
        <section
          id="workflow"
          className="scroll-mt-24 space-y-4 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            <GitBranch className="size-5 text-[#2fa866]" aria-hidden="true" />
            <span>Branches, commits &amp; pull requests</span>
          </h2>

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

        {/* Pre-PR Verification */}
        <section
          id="verify"
          className="scroll-mt-24 space-y-4 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-8"
        >
          <h2 className="font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold text-[#1f2a24]">
            Pre-PR verification
          </h2>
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

        {/* Code Standards & Security */}
        <section
          id="standards"
          className="scroll-mt-24 grid gap-5 md:grid-cols-2"
        >
          <div className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-7">
            <h2 className="font-['Gabarito',system-ui,sans-serif] text-[22px] font-bold text-[#1f2a24]">
              Code standards
            </h2>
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
            className="scroll-mt-24 rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 sm:p-7"
          >
            <h2 className="flex items-center gap-2 font-['Gabarito',system-ui,sans-serif] text-[22px] font-bold text-[#1f2a24]">
              <ShieldAlert className="size-5 text-[#2fa866]" aria-hidden="true" />
              <span>Reporting bugs &amp; security</span>
            </h2>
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
