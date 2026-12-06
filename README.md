<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg" type="image/svg+xml" />
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.svg" type="image/svg+xml" />
  <img src=".github/assets/banner-light.svg" alt="OS.learn — Learn operating systems from first principles" width="100%" />
</picture>

# OS.learn

**The operating systems course you wish your university had.**<br />
A free, code-first curriculum that takes you from _what is a kernel?_ to reasoning about schedulers, page tables, concurrency, file systems, and container isolation.

[![Live App](https://img.shields.io/badge/Live_App-OS.learn-0EA5E9?style=for-the-badge&logo=vercel&logoColor=white)](https://operatingsystemcource.vercel.app)
[![GitHub Stars](https://img.shields.io/github/stars/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&logo=github&label=Stars&color=0F172A)](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&label=Last%20commit&color=10B981)](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/commits/main)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-8B5CF6?style=for-the-badge&logo=git&logoColor=white)](#contributing)

**10 modules · 39 lessons · interactive challenges · zero paywalls**

[Overview](#overview) · [Features](#features) · [Tech stack](#tech-stack) · [Quick start](#quick-start) · [Curriculum](#curriculum) · [Architecture](#architecture) · [Deploy](#deployment)

</div>

---

## Overview

Most operating systems courses stop at definitions. OS.learn starts at the mechanism and builds the abstraction on top of it — so page tables, context switches, and file-system writes stop being trivia and start making sense.

The result is a complete learning platform, not just a lesson dump:

- **A guided path** through 10 modules and 39 lessons, from kernel basics to security and isolation.
- **A distraction-free reader** with diagrams, syntax-highlighted code, and embedded video walkthroughs.
- **Real progression** with XP, streaks, lesson completion, interactive challenges, and badges.
- **An operations console** for admins to inspect learners, analytics, and system health.

> [!NOTE]
> This repository contains the full stack: a React 19 SPA, an Express API with a built-in load balancer and shared rate limiter, and a Supabase Postgres schema protected by row-level security.

---

## Features

| | Feature | What it gives you |
| :-: | --- | --- |
| 🧭 | **A real learning path** | 10 ordered modules and 39 lessons, with module overviews, level and duration badges, and a guided sequence. |
| ⚡ | **Instant lessons** | MDX content is bundled into the frontend at build time via `import.meta.glob` — navigation feels local because it is. |
| 🧪 | **Interactive challenges** | Per-lesson quiz, terminal, and code challenges with server-side evaluation, attempts, XP, and completion tracking. |
| 📈 | **Progress that sticks** | Dashboard, streaks, XP, completed lessons, challenge progress, and badges backed by Supabase. |
| 🛠️ | **Admin console** | User management, learning analytics, and live system status behind a strict admin role gate. |
| 🎨 | **Crafted interface** | Geist typography, OKLCH design tokens, light/dark themes, responsive layouts, and reduced-motion support. |

---

## Tech stack

<div align="center">

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Postgres-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

</div>

| Layer | Tools |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, shadcn/ui, React Router 7, Framer Motion, `react-markdown` + `rehype` / `remark` |
| **Backend** | Node.js 22, Express 4, Zod 4, JWT/JWKS verification, Helmet, `express-rate-limit` |
| **Data & auth** | Supabase Auth, PostgreSQL, row-level security, `service_role` kept strictly server-side |
| **Tooling** | npm workspaces, ESLint 9, `tsc`, `tsx`, `concurrently` |
| **Deploy** | Vercel (web), Render or Railway (API) |

---

## Quick start

### Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js 22+** | `nvm use` reads the included `.nvmrc` |
| **npm 10+** | Ships with Node 22 |
| **Supabase project** | Apply [`supabase/schema.sql`](supabase/schema.sql) to create the tables and RLS policies |

### Run it locally

```bash
# 1. Clone the repository
git clone https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
cd OperatingSystemweb

# 2. Install every workspace
npm install

# 3. Create your local environment files
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env

# 4. Add your Supabase credentials, then start both apps
npm run dev
```

| Service | URL |
| --- | --- |
| Frontend | [http://localhost:3000](http://localhost:3000) |
| API | [http://localhost:3001](http://localhost:3001) |
| Health check | [http://localhost:3001/api/health](http://localhost:3001/api/health) |

> [!NOTE]
> In your Supabase project, add `http://localhost:3000/auth/callback` (plus your production domain) to the allowed redirect URLs so email confirmation links can complete.

> [!TIP]
> The frontend reads `VITE_*` variables. The legacy `NEXT_PUBLIC_*` names still work as fallbacks, but new local config should use `VITE_*` only.

<details>
<summary><strong>Environment variables</strong></summary>

<br />

#### Frontend — `frontend/.env.local`

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_SUPABASE_URL` | ✅ | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Public anon key (safe for the browser) |
| `VITE_API_URL` | ✅ | Express API origin, e.g. `http://localhost:3001` — no trailing slash |

#### Backend — `backend/.env`

| Variable | Required | Description |
| --- | :---: | --- |
| `SUPABASE_URL` | ✅ | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | ✅ | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Server-only key used for privileged queries — **never expose this** |
| `SUPABASE_JWT_SECRET` | — | Only needed for legacy symmetric JWT projects |
| `PORT` | — | API port (default `3001`) |
| `CORS_ORIGINS` | — | Comma-separated frontend origins (default `http://localhost:3000`) |
| `WEB_CONCURRENCY` | — | Express workers behind the load balancer (default `2`) |
| `RATE_LIMIT_*` | — | Rate-limit window and bucket sizes |

</details>

---

## Curriculum

| # | Module | Focus | Lessons |
| :-: | --- | --- | :-: |
| 01 | **Introduction to Operating Systems** | OS functions, kernel structures, system calls | 5 |
| 02 | **Processes and Threads** | PCBs, state transitions, context switching, IPC | 4 |
| 03 | **CPU Scheduling** | Criteria, FCFS, SJF, SRTF, priority, round robin | 4 |
| 04 | **Process Synchronization** | Critical sections, mutexes, semaphores, monitors | 4 |
| 05 | **Deadlocks** | Characterization, prevention, avoidance, Banker's algorithm | 4 |
| 06 | **Memory Management** | Contiguous allocation, paging, TLBs, segmentation | 4 |
| 07 | **Virtual Memory** | Demand paging, replacement algorithms, thrashing | 4 |
| 08 | **File Systems** | Inodes, allocation, free space, VFS, journaling | 5 |
| 09 | **Disk Management & I/O** | Disk scheduling, I/O subsystems, DMA | 3 |
| 10 | **Security & Protection** | Domains, ACLs, threats, authentication, cryptography | 2 |

Lessons live in [`frontend/content/lessons/`](frontend/content/lessons) and are discovered automatically at build time. Add an `.mdx` file with valid frontmatter and it appears in the curriculum.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser"]
    SPA["React 19 SPA"]
    Content["Bundled MDX lessons"]
  end

  Auth["Supabase Auth"]
  API["Express API<br/>load balancer + shared rate limiter"]
  DB[("Supabase Postgres<br/>row-level security")]

  SPA -- "instant read" --> Content
  SPA -- "sign in / sign up" --> Auth
  SPA -- "Bearer JWT + JSON" --> API
  API -- "verify JWT (JWKS / secret)" --> Auth
  API -- "query / mutate" --> DB
```

| Security layer | Implementation |
| --- | --- |
| **Session** | Supabase Auth with short-lived JWTs |
| **User routes** | `authMiddleware` verifies `Authorization: Bearer <token>` |
| **Admin routes** | `adminMiddleware` enforces `app_metadata.role === "admin"` |
| **Validation** | Zod schemas on every mutation endpoint |
| **Data access** | Row-level security on all Supabase tables |
| **API hardening** | Helmet, explicit CORS allowlist, shared sliding-window rate limits |

Read the full breakdown in [`ARCHITECTURE.md`](ARCHITECTURE.md) and the design system in [`DESIGN.md`](DESIGN.md).

<details>
<summary><strong>Repository layout</strong></summary>

<br />

```text
.
├── frontend/
│   ├── content/lessons/        # 39 MDX lessons, bundled at build time
│   ├── lib/                    # API client, auth context, local curriculum
│   ├── components/             # Landing, reader, challenge, admin UI
│   ├── src/pages/              # Home, Curriculum, Learn, Dashboard, Admin, Profile
│   └── vercel.json             # SPA rewrites, CSP, security headers
├── backend/
│   └── src/
│       ├── load-balancer.ts    # Least-connections balancer + shared limiter
│       ├── middleware/         # Auth, admin gate, Zod validation
│       ├── routes/             # health, auth, users, modules, lessons, progress…
│       └── services/           # Business logic & Supabase integration
├── supabase/schema.sql         # Tables, policies, and RLS setup
├── render.yaml                 # Render blueprint for the API
└── railway.toml                # Railway build/deploy config
```

</details>

---

## Scripts

| Command | Workspace | Description |
| --- | --- | --- |
| `npm run dev` | Root | Run frontend and backend concurrently |
| `npm run build` | Frontend | Type-check (`tsc -b`) and build the Vite SPA to `frontend/dist` |
| `npm run build:backend` | Backend | Compile the Express API to `backend/dist` |
| `npm run build:all` | Root | Build frontend and backend in sequence |
| `npm run typecheck` | All | Run `tsc --noEmit` across every workspace |
| `npm run lint` | Frontend | Run ESLint |
| `npm run db:seed` | Root | Sync bundled modules and lessons into Supabase |

---

## API & rate limits

The Express API is mounted at `/api/*` and is grouped into three access tiers:

| Tier | Endpoints | Access |
| --- | --- | --- |
| **Public** | `/api/health`, `/api/modules`, `/api/lessons` | No auth required |
| **Learner** | `/api/progress`, `/api/challenges`, `/api/badges`, `/api/dashboard`, `/api/users/me` | Bearer JWT |
| **Admin** | `/api/admin/*`, curriculum mutations | `app_metadata.role === "admin"` |

<details>
<summary><strong>Rate limiting & load balancing</strong></summary>

<br />

The API starts a small load balancer on `PORT` (default `3001`) that distributes requests across `WEB_CONCURRENCY` Express workers using a least-active-connections policy. The balancer owns a **shared** sliding-window rate limiter, so limits apply across every worker.

| Bucket | Default limit / minute | Applies to |
| --- | :-: | --- |
| `global` | 300 | Ordinary authenticated reads |
| `auth` | 30 | `/api/auth/*`, `/api/presence/*` |
| `write` | 60 | Challenge attempts and mutations |
| `health` | 120 | `/api/health` |

Limits are keyed per authenticated user and fall back to the client IP for public requests. Verified admins bypass all limits; `/api/admin/*` is also exempt. Every other response carries `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset`; a blocked request gets `429` with `Retry-After`.

</details>

---

## Deployment

### Frontend — Vercel

[`frontend/vercel.json`](frontend/vercel.json) already configures workspace install, the Vite build, SPA rewrites, and strict security headers. Set the Vercel **Root Directory** to `frontend`, then add these project variables:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=https://your-api.example.com
```

### API — Render or Railway

Blueprint configs are included in [`render.yaml`](render.yaml) and [`railway.toml`](railway.toml).

| Setting | Value |
| --- | --- |
| Install | `npm ci --include=dev` |
| Build | `npm run build --workspace @os-learn/backend` |
| Start | `npm run start --workspace @os-learn/backend` |
| Health check | `/api/health` |

Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CORS_ORIGINS` in the dashboard.

> [!IMPORTANT]
> `CORS_ORIGINS` must list the deployed frontend origin (for example, `https://operatingsystemcource.vercel.app`). Origins are normalized, so trailing slashes are safe.

---

## Contributing

Contributions are welcome — a typo fix, a clearer diagram, or a whole new lesson.

1. Fork the repository and branch from `main` using `feat/...`, `fix/...`, or `docs/...`.
2. Keep curriculum content in [`frontend/content/lessons/`](frontend/content/lessons) with valid frontmatter.
3. Run `npm run typecheck` and `npm run lint` before opening a pull request.
4. Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md) and link any related issue.

[Report a bug](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues/new?template=bug_report.md) · [Request a feature](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues/new?template=feature_request.md)

---

## Security

Please report vulnerabilities privately — see [`SECURITY.md`](SECURITY.md). Do **not** open a public issue for a security problem.

---

<div align="center">

**If OS.learn helped you understand the machine, a ⭐ goes a long way.**

[Live app](https://operatingsystemcource.vercel.app) · [Star the repo](https://github.com/JEEVANANTHAMP12/OperatingSystemweb) · [Back to top](#oslearn)

<sub>Built with TypeScript and curiosity.</sub>

</div>
