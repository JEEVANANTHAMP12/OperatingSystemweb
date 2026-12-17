# Contributing to OS.learn

Thank you for helping make **OS.learn** better — whether you are fixing a typo in a kernel lesson, adding a diagram or challenge, polishing UI components, or hardening the API.

> [!IMPORTANT]
> By participating in this repository, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

> [!TIP]
> New to the codebase? Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) to see how the React + Vite frontend and Express + Supabase backend connect, and [`docs/DESIGN.md`](docs/DESIGN.md) for layout and design conventions.

---

## Table of Contents

- [Ways to Contribute](#ways-to-contribute)
- [Local Setup](#local-setup)
- [Repository Layout](#repository-layout)
- [Authoring Lessons, Diagrams & Challenges](#authoring-lessons-diagrams--challenges)
- [Branches, Commits & Pull Requests](#branches-commits--pull-requests)
- [Pre-PR Verification](#pre-pr-verification)
- [Code Standards](#code-standards)
- [Reporting Bugs & Security](#reporting-bugs--security)

---

## Ways to Contribute

| Area | How to get started |
| --- | --- |
| 🐛 Report a bug | Open a [Bug Report](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues/new?template=bug_report.md) |
| ✨ Propose a feature | Open a [Feature Request](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues/new?template=feature_request.md) |
| 📚 Curriculum lessons | Add or edit `.mdx` files under [`frontend/content/lessons/`](frontend/content/lessons) |
| 🧩 Interactive challenges | Add or refine challenges in [`frontend/content/curriculum.json`](frontend/content/curriculum.json) |
| 🎨 UI / UX & landing polish | Update components in [`frontend/components/`](frontend/components) or [`frontend/src/`](frontend/src) |
| 🛠️ Backend API & tests | Contribute routes, services, or tests in [`backend/src/`](backend/src) and [`backend/tests/`](backend/tests) |
| 📖 Documentation | Improve this guide, [`README.md`](README.md), or files in [`docs/`](docs) |

> [!NOTE]
> Looking for a starter task? Check open issues tagged `good first issue`, or open an issue describing what you plan to work on so maintainers can confirm direction before you write a large PR.

---

## Local Setup

### Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js 22+** | Match [`.nvmrc`](.nvmrc) (`nvm use`) |
| **npm 10+** | Included with Node 22 |
| **Supabase project (optional)** | Only needed when testing authentication, saved progress, certificates, email OTP, or admin routes |

### Install & Run

1. **Fork** the repository on GitHub, then clone your fork:

```bash
git clone https://github.com/<your-username>/OperatingSystemweb.git
cd OperatingSystemweb
git remote add upstream https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
npm install
```

2. **Configure environment files** (copy examples):

```bash
# macOS / Linux / Git Bash
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

```powershell
# Windows PowerShell
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env
```

> [!TIP]
> **Working only on UI, landing sections, or curriculum Markdown?** You can leave Supabase credentials blank — the backend still boots in local content mode and serves curriculum & health endpoints (`npm test` verifies this automatically). When working on auth, progress, OTP emails, or admin routes, apply [`supabase/schema.sql`](supabase/schema.sql) in your Supabase project and populate `frontend/.env.local` + `backend/.env`.

3. **Start both dev servers**:

```bash
npm run dev
```

| Service | Local URL |
| --- | --- |
| Frontend (Vite) | `http://localhost:3000` |
| Backend API (Express) | `http://localhost:3001` |
| Health check | `http://localhost:3001/api/health` |

---

## Repository Layout

```text
.
├── frontend/
│   ├── content/
│   │   ├── lessons/            # 39 bundled MDX lessons (discovered at build time)
│   │   └── curriculum.json     # Canonical 10 modules + interactive challenges
│   ├── public/videos/          # Local lesson walkthrough MP4/poster/VTT assets
│   ├── components/
│   │   ├── ui/                 # @base-ui/react + shadcn primitives (Button, Sheet, Card, Input...)
│   │   ├── landing/            # Hero, Features, CurriculumPreview, Contributors, Faq, Cta
│   │   └── auth/               # Login, Register, Forgot/Reset Password OTP forms
│   ├── src/
│   │   ├── components/         # ProtectedLayout, AdminOnlyLayout, MobileBottomNav, diagrams, runner
│   │   ├── pages/              # Route views (Home, Learn, Curriculum, Dashboard, Profile, Admin)
│   │   └── globals.css         # Global palette tokens, Plus Jakarta Sans / Inter, keyframes
│   ├── lib/                    # API client, AuthContext, XP helpers, lesson helpers
│   └── scripts/seed.mjs        # Seeds lessons & challenges into Supabase
├── backend/
│   ├── src/                    # Express app, routes, middleware, Supabase services, email service
│   └── tests/                  # Node test runner suite (`node --import tsx --test tests/*.test.ts`)
├── supabase/schema.sql         # Database tables, indexes, and Row Level Security policies
├── docs/                       # ARCHITECTURE.md, DESIGN.md, ADMIN_DESIGN.md
└── .github/                    # CI workflow, PR template, and issue templates
```

---

## Authoring Lessons, Diagrams & Challenges

### 1. Lessons (`frontend/content/lessons/*.mdx`)

Lessons live in [`frontend/content/lessons/`](frontend/content/lessons) and follow the `MM-LL-kebab-slug.mdx` naming convention:

- `MM`: Two-digit module number (`01` through `10`)
- `LL`: Two-digit lesson order within that module (`01`, `02`, ...)
- `kebab-slug`: Matches `slug` in frontmatter and becomes `/learn/<slug>`

Example: `06-03-paging.mdx` → Module 06, Lesson 3, route `/learn/paging`.

#### Required Frontmatter

```yaml
---
title: "6.3 Paging"
slug: "paging"
module: "memory-management"
order: 3
duration: "14 min"
level: "Beginner"
description: "Page tables, address translation, and how the CPU walks them in hardware."
---
```

| Field | Required | Allowed / Expected Values |
| --- | :---: | --- |
| `title` | ✅ | Display title (prefixed with `<module>.<order>`) |
| `slug` | ✅ | Unique across all lessons; matches the filename slug |
| `module` | ✅ | One of the 10 canonical module slugs in [`curriculum.json`](frontend/content/curriculum.json) |
| `order` | ✅ | 1-based position inside the module |
| `duration` | ✅ | Estimated reading time (e.g. `"12 min"`) |
| `level` | ✅ | `Beginner`, `Intermediate`, or `Advanced` |
| `description` | ✅ | Concise summary displayed in curriculum previews |

#### Diagrams, Code & Video Guidelines

- **Interactive SVG diagrams**: Complex architecture visuals live in [`LessonDiagram.tsx`](frontend/src/components/learn/LessonDiagram.tsx) and map via [`frontend/lib/lesson.ts`](frontend/lib/lesson.ts).
- **Text figures**: For quick inline flows, use fenced ```` ```text ```` blocks with clean ASCII/Unicode alignment.
- **Code examples**: Prefer realistic C, POSIX CLI, or pseudo-kernel examples with brief line-by-line explanations of hardware/kernel state changes.
- **Videos**: Standard YouTube links (`[▶ Watch: Title](https://www.youtube.com/watch?v=...)`) render automatically via `mdx-content.tsx` (`16:9` privacy-enhanced embed).

### 2. Challenges (`frontend/content/curriculum.json`)

Interactive checkpoints are registered under `"challenges"` in [`frontend/content/curriculum.json`](frontend/content/curriculum.json). Each challenge links to an existing `moduleSlug` and `lessonSlug`:

```json
{
  "slug": "chal-01-system-calls",
  "moduleSlug": "introduction-to-operating-systems",
  "lessonSlug": "system-calls",
  "title": "User Mode vs Kernel Mode",
  "description": "Identify the mechanism a user program uses to safely request a privileged OS service.",
  "type": "quiz",
  "instructions": "...",
  "starterCode": null,
  "solution": "b",
  "testCases": [{ "accept": ["b", "system call", "trap"] }],
  "orderIndex": 1,
  "xpPoints": 10
}
```

Supported `type` values are `"quiz"`, `"terminal"`, and `"code"`. When adding or modifying lessons/challenges, run `npm test` to confirm `curriculum.test.ts` and `challenges.test.ts` validate all mappings and solutions.

If your change updates curriculum metadata in Supabase, sync the database with:

```bash
npm run db:seed
```

---

## Branches, Commits & Pull Requests

### Branch Naming

Always branch from an up-to-date `main` branch:

- `feat/<short-name>` — new features or pages
- `fix/<short-name>` — bug fixes or security hardening
- `content/<short-name>` — lesson rewrites, diagrams, or challenges
- `docs/<short-name>` — documentation updates only
- `refactor/<short-name>` / `chore/<short-name>` — internal cleanup or tooling

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat: add virtual memory TLB checkpoint challenge
fix: prevent horizontal overflow in tablet landing header
content: clarify Banker's algorithm safety sequence example
docs: expand CONTRIBUTING guide with challenge schema
```

Allowed types: `feat`, `fix`, `content`, `docs`, `refactor`, `chore`, `test`, `style`, `build`, `ci`.

### Pull Request Process

1. Rebase onto the latest upstream `main`:
   ```bash
   git fetch upstream && git rebase upstream/main
   ```
2. Keep **one focused scope per PR** so reviews stay fast and clean.
3. Fill out the [PR template](.github/PULL_REQUEST_TEMPLATE.md) clearly.
4. For any UI change, attach **before/after screenshots** on both **desktop & mobile** viewports (and in **Light + Dark modes**).

---

## Pre-PR Verification

> [!IMPORTANT]
> GitHub Actions runs the exact checks in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every pull request targeting `main`. Run all four locally before opening or updating a PR:

```bash
npm run typecheck   # TypeScript checks across frontend & backend
npm run lint        # ESLint check across @os-learn/frontend
npm test            # Backend unit & integration suite (28 tests)
npm run build:all   # Production frontend (tsc -b + vite) & backend build
```

---

## Code Standards

- **Strict TypeScript**: Avoid `any`; explicitly type props, API payloads, and hooks.
- **UI Consistency & Tokens**: Reuse primitives in [`frontend/components/ui/`](frontend/components/ui) and global CSS tokens (`--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`, and `--landing-*`) in [`frontend/src/globals.css`](frontend/src/globals.css) so Light Mode (`#ffffff` / `#f2f6fc` / `#2563eb`) and Dark Mode stay synchronized.
- **Server Validation**: Validate all backend inputs with Zod and keep authorization/RBAC checks server-side.
- **Accessibility & Motion**: Support keyboard navigation, proper `aria-*` attributes, and `prefers-reduced-motion: reduce` (`motion-reduce:transition-none`).
- **No Secrets in Git**: Never commit `.env`, `.env.local`, API keys, or SMTP credentials.

---

## Reporting Bugs & Security

- **Bugs**: Search [existing issues](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues) first, then file a [Bug Report](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues/new?template=bug_report.md) with reproduction steps, environment details, and console/network output.
- **Security**: Never disclose vulnerabilities in a public issue or PR. Follow [`SECURITY.md`](SECURITY.md) for private reporting.

---

Every typo fix, diagram, challenge, and improvement helps learners understand operating systems from first principles. Thank you for contributing!
