<div align="center">

<h1>OS.learn <small>(OS 101)</small></h1>

<p>
  <strong>An interactive operating systems course built from first principles.</strong><br />
  Short lessons, visual diagrams, real C code examples, and synced reading progress — free and open source.
</p>

<p>
  <a href="https://operatingsystemcource.vercel.app">
    <img src="https://img.shields.io/badge/Live_App-OS.learn-2fa866?style=for-the-badge&logo=vercel&logoColor=white" alt="Live App" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/JEEVANANTHAMP12/OperatingSystemweb/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/stargazers">
    <img src="https://img.shields.io/github/stars/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&logo=github&label=Stars&color=1f2a24" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/graphs/contributors">
    <img src="https://img.shields.io/github/contributors/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&color=58cc02&label=Contributors" alt="Contributors" />
  </a>
  <a href="CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-Welcome-1e7a47?style=for-the-badge" alt="PRs Welcome" />
  </a>
</p>

<p>
  <sub><strong>10 Modules</strong> &bull; <strong>39 Lessons</strong> &bull; <strong>XP &amp; Streaks</strong> &bull; <strong>8-Digit OTP Auth</strong> &bull; <strong>Admin Console</strong></sub>
</p>

<h4>
  <a href="#features">Features</a> &middot;
  <a href="#pages--routes">Routes</a> &middot;
  <a href="#project-structure">Project Structure</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#curriculum">Curriculum</a> &middot;
  <a href="#scripts">Scripts</a> &middot;
  <a href="#deployment">Deploy</a> &middot;
  <a href="CONTRIBUTING.md">Contribute</a>
</h4>

</div>

---

## Features

- **Blob Cast Landing Page (`/`)** — Playful green-themed marketing page with an interactive Round Robin scheduling preview + quick check quiz, feature toggles, module overview, live GitHub contributor wall, and FAQ accordion.
- **Standalone Learner Workspace (`/learn`)** — Distraction-free **`OS 101`** reader with a fixed, independently scrollable sidebar, live lesson search, reading progress bar, XP & streak tracking, interactive SVG diagrams, syntax-highlighted C snippets, personal notes, and sticky Previous / Next navigation.
- **Modern Auth Flow (`/login`, `/register`)** — Split-screen sign-in and sign-up pages with live password strength meter synced to Zod validation, Supabase authentication, **8-digit email OTP** verification & password reset, and welcome emails.
- **Privacy, Cookies & Contributing (`/privacy`, `/cookies`, `/contributing`)** — Unified theme pages for data privacy, interactive cookie consent preferences (synced with backend), and an in-app copy-friendly contributing guide.
- **Role-Based Admin Console (`/admin/*`)** — Dedicated **`OS 101 • Admin`** workspace for live API/DB health, user role management, 30-day signup analytics, SMTP Email Center, system logs, and collected cookie consents.
- **Offline / Local Content Mode** — The backend boots cleanly without Supabase credentials so new contributors can work on UI and Markdown lessons immediately.

---

## Pages & Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page (`BlobCastLanding`) |
| `/login` | Public | Split-screen sign-in page |
| `/register` | Public | Split-screen sign-up page with live password strength meter |
| `/forgot-password`, `/reset-password` | Public | 8-digit OTP password reset flow |
| `/privacy` | Public | Privacy Policy page |
| `/cookies` | Public | Cookie Policy & interactive consent controls |
| `/contributing` | Public | In-app Contributing Guide |
| `/learn`, `/learn/:slug` | Learner | Standalone **`OS 101`** lesson reader & progress workspace |
| `/profile` | Learner | Profile name, avatar, password, and account settings |
| `/admin` | Admin | Dashboard overview (API, DB, live users, recent accounts) |
| `/admin/users` | Admin | Search accounts, grant or revoke admin access |
| `/admin/analytics` | Admin | 30-day signups chart, module completion & recent activity |
| `/admin/emails` | Admin | SMTP health check, test email, compose & broadcast center |
| `/admin/system` | Admin | Health checks, builds, DB tables, logs & cookie consents |

> `/dashboard` and `/curriculum` automatically redirect to `/learn`. Signed-out users hitting `/admin/*` are redirected to `/`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, `@base-ui/react` + shadcn/ui, React Router 7, Motion, Lucide Icons, `react-markdown` (`remark-gfm`, `rehype-slug`) |
| **Backend** | Node.js 22, Express 4, Zod 4, JWT/JWKS verification (`jose`), Helmet, `express-rate-limit`, Nodemailer |
| **Database & Auth** | Supabase Auth + PostgreSQL with Row-Level Security |
| **Testing & CI** | Vitest (frontend), Node test runner (`node --import tsx --test`, backend), ESLint 9, `tsc --noEmit`, GitHub Actions |
| **Deployment** | Vercel (Frontend SPA) & Render (Express API) |

---

## Project Structure

A beginner-friendly overview of where everything lives:

```text
OperatingSystemweb/
├── frontend/                     # React 19 + Vite SPA (@os-learn/frontend)
│   ├── content/
│   │   ├── lessons/              # 39 bundled MDX lessons (MM-LL-slug.mdx)
│   │   └── curriculum.json       # Canonical 10 modules metadata
│   ├── public/                   # Static assets, favicon, walkthrough videos
│   ├── components/               # Shared UI & helper components
│   │   ├── auth/                 # Login / Register / OTP form helpers
│   │   ├── magicui/              # DotPattern backdrop used on auth reset pages
│   │   ├── ui/                   # Reusable primitives (Button, Card, Input, Sheet...)
│   │   ├── account-menu.tsx      # Avatar dropdown menu
│   │   ├── cookie-consent.tsx    # Cookie banner & settings modal
│   │   ├── mdx-content.tsx       # Custom Markdown / YouTube / code block renderers
│   │   └── theme-provider.tsx    # Light / Dark mode provider
│   ├── src/
│   │   ├── App.tsx               # All routes & error boundary
│   │   ├── globals.css           # Global theme tokens, fonts & keyframes
│   │   ├── components/
│   │   │   ├── admin/            # AdminUi helpers (PageHeading, Skeleton, StatusDot)
│   │   │   ├── landing/          # BlobCastLanding.tsx
│   │   │   ├── layout/           # DirectionalTransition & MobileBottomNav
│   │   │   ├── learn/            # LessonDiagram, LessonMedia, TakeNotes
│   │   │   ├── AdminOnlyLayout.tsx
│   │   │   └── ProtectedLayout.tsx
│   │   └── pages/
│   │       ├── admin/            # Dashboard, Users, Analytics, Emails, System
│   │       ├── HomePage.tsx      # `/`
│   │       ├── LearnPage.tsx     # `/learn` (standalone OS 101 reader)
│   │       ├── LoginPage.tsx     # `/login`
│   │       ├── RegisterPage.tsx  # `/register`
│   │       ├── AuthPages.tsx     # Forgot / Reset password pages
│   │       ├── ProfilePage.tsx   # `/profile`
│   │       ├── PrivacyPolicyPage.tsx
│   │       ├── CookiePolicyPage.tsx
│   │       ├── ContributingPage.tsx
│   │       └── NotFoundPage.tsx  # Animated Blob Cast 404 page
│   ├── lib/                      # API client, AuthContext, validation, XP & cookie helpers
│   ├── tests/                    # Vitest tests
│   └── index.html                # Google Fonts (Nunito, Gabarito, Figtree, DM Mono) & CSP
│
├── backend/                      # Express 4 REST API (@os-learn/backend)
│   ├── src/
│   │   ├── app.ts                # Express app assembly & middleware chain
│   │   ├── config.ts             # Env parsing & defaults
│   │   ├── index.ts              # Entry point
│   │   ├── load-balancer.ts      # Worker balancer + shared rate limiter
│   │   ├── middleware/           # auth, admin RBAC (with coalesced cache), HTTPS, errors
│   │   ├── routes/               # health, users, modules, lessons, progress, privacy, admin
│   │   ├── schemas/              # Zod request validation schemas
│   │   ├── services/             # Business logic, Supabase client, SMTP email service
│   │   └── types/                # Shared TypeScript interfaces
│   └── tests/                    # 34 unit & integration tests
│
├── docs/                         # ARCHITECTURE.md, DESIGN.md, ADMIN_DESIGN.md
├── .github/                      # CI workflow, keep-warm cron, PR & issue templates
├── render.yaml                   # Render API deployment blueprint
├── CONTRIBUTING.md               # Contribution guide (also live at /contributing)
├── CODE_OF_CONDUCT.md            # Community standards
└── SECURITY.md                   # Private vulnerability reporting
```

> **Note:** Local Supabase SQL schema/migration files live in `supabase/` locally and are intentionally gitignored from the public repository.

---

## Quick Start

### Prerequisites

- **Node.js `22+`** (matches [`.nvmrc`](.nvmrc))
- **npm `10+`**
- **Supabase project** *(optional — only needed for auth, saved progress, email OTP, and admin routes)*

### Setup & Run

```bash
# 1. Clone and install all workspaces
git clone https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
cd OperatingSystemweb
npm install
```

```bash
# 2a. macOS / Linux / Git Bash
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

```powershell
# 2b. Windows PowerShell
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env
```

```bash
# 3. Start frontend (:3000) and backend (:3001) together
npm run dev
```

| Service | URL |
| --- | --- |
| **Web App** | http://localhost:3000 |
| **API Server** | http://localhost:3001 |
| **Health Check** | http://localhost:3001/api/health |

<details>
<summary><strong>Environment Variables Reference</strong></summary>

<br />

#### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_SUPABASE_URL` | Optional | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Optional | Public Supabase anon key |
| `VITE_API_URL` | Yes | Express API origin (e.g. `http://localhost:3001`) |

#### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | :---: | --- |
| `SUPABASE_URL` | Optional | Supabase project URL |
| `SUPABASE_ANON_KEY` | Optional | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only key (**never expose to clients**) |
| `PORT` | No | API port (default `3001`) |
| `CORS_ORIGINS` | No | Comma-separated allowed frontend origins |
| `FORCE_HTTPS` | No | Redirect/reject non-loopback HTTP in production |
| `APP_URL` | No | Public frontend URL used inside onboarding email links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` | No | Optional SMTP settings for OTP, welcome & progress emails |

</details>

---

## Curriculum

| # | Module | Core Concepts | Lessons |
| :-: | --- | --- | :-: |
| `01` | **Introduction to Operating Systems** | OS goals, kernel architectures, dual-mode traps & system calls | 5 |
| `02` | **Processes and Threads** | PCBs, lifecycle states, context switches, threads & IPC | 4 |
| `03` | **CPU Scheduling** | Metrics, FCFS, SJF, SRTF, priority, round robin & thread scheduling | 4 |
| `04` | **Process Synchronization** | Race conditions, critical sections, mutexes, semaphores & monitors | 4 |
| `05` | **Deadlocks** | Coffman conditions, prevention, avoidance, Banker's algorithm & recovery | 4 |
| `06` | **Memory Management** | Logical/physical addressing, allocation, paging, TLBs & segmentation | 4 |
| `07` | **Virtual Memory** | Demand paging, page replacement (FIFO, Optimal, LRU), thrashing | 4 |
| `08` | **File Systems** | File abstractions, directories, allocation, free space & VFS | 5 |
| `09` | **Disk Management & I/O** | Disk geometry, SSDs, disk scheduling & DMA / I/O subsystems | 3 |
| `10` | **Security & Protection** | Domains, ACLs, threats, authentication & cryptography | 2 |

---

## Scripts

| Command | Scope | Description |
| --- | --- | --- |
| `npm run dev` | Root | Run Vite frontend (`:3000`) and Express API (`:3001`) concurrently |
| `npm run typecheck` | All | Run `tsc --noEmit` across frontend and backend |
| `npm run lint` | Frontend | Run ESLint across `@os-learn/frontend` |
| `npm test` | All | Run backend tests (34 passing) and frontend Vitest tests (4 passing) |
| `npm run build:all` | Root | Build production frontend and backend bundles |
| `npm run db:seed` | Root | Seed bundled modules, lessons, and badges into Supabase |

---

## Deployment

### Frontend — Vercel
Set the Vercel **Root Directory** to `frontend` and configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL`.

### Backend API — Render
Deploy using [`render.yaml`](render.yaml):
- **Install**: `npm ci --include=dev`
- **Build**: `npm run build --workspace @os-learn/backend`
- **Start**: `npm run start --workspace @os-learn/backend`
- **Health Check**: `/api/health`

[`.github/workflows/keep-warm.yml`](.github/workflows/keep-warm.yml) pings `/api/health` every 2 hours to keep the free-tier API warm.

---

## Contributing & Security

- Read the guide in-app at **`/contributing`** or in [`CONTRIBUTING.md`](CONTRIBUTING.md).
- Follow our [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Report security issues privately via [`SECURITY.md`](SECURITY.md) — never open a public issue.

<div align="center">

<sub>Built with TypeScript, React, Express, and systems curiosity.</sub>

</div>
