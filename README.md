<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg" type="image/svg+xml" />
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.svg" type="image/svg+xml" />
  <img src=".github/assets/banner-light.svg" alt="OS.learn — Operating Systems from First Principles" width="100%" />
</picture>

<br />

<h1>OS.learn</h1>

<p>
  <strong>The interactive operating systems course built from first principles.</strong><br />
  Trace system calls, CPU schedulers, page tables, concurrency locks, file systems, and security in the browser — free forever with synced progress.
</p>

<p>
  <a href="https://operatingsystemcource.vercel.app">
    <img src="https://img.shields.io/badge/Live_App-OS.learn-2563EB?style=for-the-badge&logo=vercel&logoColor=white" alt="Live App" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/JEEVANANTHAMP12/OperatingSystemweb/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/stargazers">
    <img src="https://img.shields.io/github/stars/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&logo=github&label=Stars&color=1F2937" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/graphs/contributors">
    <img src="https://img.shields.io/github/contributors/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&color=3B82F6&label=Contributors" alt="Contributors" />
  </a>
  <a href="CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-Welcome-10B981?style=for-the-badge" alt="PRs Welcome" />
  </a>
</p>

<p>
  <sub><strong>10 Modules</strong> &bull; <strong>39 Lessons</strong> &bull; <strong>Interactive Checkpoints</strong> &bull; <strong>Light &amp; Dark Themes</strong> &bull; <strong>Role-Based Admin Console</strong></sub>
</p>

<h4>
  <a href="#views">Views</a>
  <span> &middot; </span>
  <a href="#features">Features</a>
  <span> &middot; </span>
  <a href="#tech-stack">Tech Stack</a>
  <span> &middot; </span>
  <a href="#quick-start">Quick Start</a>
  <span> &middot; </span>
  <a href="#curriculum">Curriculum</a>
  <span> &middot; </span>
  <a href="#architecture">Architecture</a>
  <span> &middot; </span>
  <a href="#deployment">Deploy</a>
  <span> &middot; </span>
  <a href="CONTRIBUTING.md">Contribute</a>
</h4>

</div>

---

## Views

> Adaptive **Light & Dark** hero canvas with interactive kernel scene simulation, HD module walkthroughs, citation-grounded learning cards, and an editorial slide-over mobile drawer.

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/preview-hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/preview-hero-light.png" />
  <img src=".github/assets/preview-hero-light.png" alt="OS.learn Hero Preview" width="100%" />
</picture>

</div>

<table>
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/preview-hero-light.png" alt="Desktop Light Mode — OS.learn" />
      <br />
      <sub><strong>Desktop Light Mode</strong> &mdash; Soft-blue NotebookLM-inspired surfaces, scene switcher &amp; single-row header</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/preview-hero-dark.png" alt="Desktop Dark Mode — OS.learn" />
      <br />
      <sub><strong>Desktop Dark Mode</strong> &mdash; Deep slate canvas with live CPU / Page Table scene simulation</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/preview-community.png" alt="Contributors & Open Source Callout" />
      <br />
      <sub><strong>Open-Source Community Section</strong> &mdash; Live GitHub contributor wall &amp; contributing guide CTA</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/preview-mobile-video.png" alt="Mobile Walkthrough & Interactive Citation Cards" width="52%" />
      <br />
      <sub><strong>Responsive Mobile View</strong> &mdash; Embedded Module 1.1 video preview, interactive trace chips &amp; slide-over drawer</sub>
    </td>
  </tr>
</table>

---

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Interactive Kernel Curriculum</h3>
      <p>10 modules and 39 bundled <code>.mdx</code> lessons with ASCII/SVG architecture diagrams, syntax-highlighted C &amp; Linux snippets, and clickable concept citations.</p>
    </td>
    <td width="50%" valign="top">
      <h3>Quiz, Terminal &amp; Code Challenges</h3>
      <p>Hands-on checkpoints stored in <code>curriculum.json</code> award XP, unlock achievement badges, and issue module completion certificates.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Passwordless-Ready 8-Digit OTP &amp; SMTP</h3>
      <p>Supabase email verification &amp; password reset with <strong>8-digit one-time codes</strong>, backed by custom SMTP onboarding welcome &amp; milestone emails.</p>
    </td>
    <td width="50%" valign="top">
      <h3>Admin Console &amp; Offline Dev Mode</h3>
      <p>Dedicated <code>/admin</code> dashboard for RBAC user management, analytics, and system telemetry — plus zero-config local curriculum mode when Supabase keys are omitted.</p>
    </td>
  </tr>
</table>

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, `@base-ui/react` + shadcn/ui, React Router 7, Motion, Lucide, `react-markdown` + `rehype` / `remark` |
| **Backend** | Node.js 22, Express 4, Zod 4, JWT/JWKS verification (`jose`), Helmet, `express-rate-limit`, Nodemailer |
| **Data & Auth** | Supabase Auth, PostgreSQL with Row-Level Security ([`supabase/schema.sql`](supabase/schema.sql)), server-only `service_role` |
| **Quality & CI** | npm workspaces, ESLint 9, `tsc --noEmit`, Node test runner (`28` tests), GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) |
| **Deployment** | Vercel (SPA + strict CSP headers), Render (Express API blueprint) |

---

## Quick Start

### Prerequisites

| Requirement | Version / Notes |
| --- | --- |
| **Node.js** | `22+` (`nvm use` reads [`.nvmrc`](.nvmrc)) |
| **npm** | `10+` (ships with Node 22) |
| **Supabase (optional)** | Apply [`supabase/schema.sql`](supabase/schema.sql) for auth, progress, certificates, OTP, and admin views |

### Run Locally

```bash
# 1. Clone the repository and install all workspaces
git clone https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
cd OperatingSystemweb
npm install
```

```bash
# 2a. macOS / Linux / Git Bash — copy env templates
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

```powershell
# 2b. Windows PowerShell — copy env templates
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.env.example backend/.env
```

```bash
# 3. Start frontend (:3000) and backend (:3001) concurrently
npm run dev
```

| Service | Local URL |
| --- | --- |
| **Web App** | [http://localhost:3000](http://localhost:3000) |
| **API Base** | [http://localhost:3001](http://localhost:3001) |
| **Health Check** | [http://localhost:3001/api/health](http://localhost:3001/api/health) |

> [!NOTE]
> Signup verification and password reset use **8-digit one-time email codes**. In Supabase **Authentication → Email Templates**, ensure `{{ .Token }}` is included in **Confirm signup** and **Reset password** templates so learners can enter the 8-digit code in the app, and add your app origin + `/auth/callback` to allowed redirect URLs.

> [!TIP]
> **Quick UI / Lesson Iteration**: Leaving Supabase keys blank still boots both servers and serves the full curriculum and health endpoints cleanly.

<details>
<summary><strong>Environment Variables Reference</strong></summary>

<br />

#### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_SUPABASE_URL` | ✅ | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Public Supabase anon key (browser-safe) |
| `VITE_API_URL` | ✅ | Express API origin (e.g. `http://localhost:3001`, no trailing slash) |

#### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | :---: | --- |
| `SUPABASE_URL` | ✅ | Supabase project URL |
| `SUPABASE_ANON_KEY` | ✅ | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Server-only privileged key (**never expose to clients**) |
| `SUPABASE_JWT_SECRET` | — | Optional legacy HS256 JWT secret fallback |
| `PORT` | — | API port (default `3001`) |
| `CORS_ORIGINS` | — | Comma-separated allowed frontend origins (default `http://localhost:3000`) |
| `FORCE_HTTPS` | — | Redirect/reject non-loopback HTTP in production |
| `APP_URL` | — | Public frontend URL used inside onboarding email CTAs |
| `WEB_CONCURRENCY` | — | Express workers behind the balancer (`1` recommended for consistent in-memory caches/logs) |
| `RATE_LIMIT_*` | — | Shared rate-limiter controls (`ENABLED`, `WINDOW_MS`, `GLOBAL`, `AUTH`, `WRITE`, `HEALTH`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` | — | Optional SMTP transport (e.g. Gmail App Password / Resend SMTP) for welcome & first-lesson emails |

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
| `06` | **Memory Management** | Logical/physical addressing, contiguous allocation, paging, TLBs & segmentation | 4 |
| `07` | **Virtual Memory** | Demand paging, page replacement (FIFO, Optimal, LRU), frame allocation & thrashing | 4 |
| `08` | **File Systems** | File abstractions, directories, allocation, free space & VFS implementation | 5 |
| `09` | **Disk Management & I/O** | Disk geometry, SSDs, disk scheduling algorithms & DMA / I/O subsystems | 3 |
| `10` | **Security & Protection** | Domains, ACLs, system threats, authentication & cryptography | 2 |

Lessons live in [`frontend/content/lessons/`](frontend/content/lessons) (`MM-LL-slug.mdx`), challenges live in [`frontend/content/curriculum.json`](frontend/content/curriculum.json), and walkthrough videos live in [`frontend/public/videos/`](frontend/public/videos).

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser SPA (React 19 + Vite)"]
    UI["Landing / Learn / Dashboard / Admin"]
    MDX["Bundled 39 MDX Lessons + Videos"]
  end

  Auth["Supabase Auth<br/>(JWKS + 8-Digit OTP)"]
  API["Express 4 API<br/>Load Balancer + Shared Rate Limiter"]
  DB[("Supabase Postgres<br/>Row-Level Security")]
  Mail["Custom SMTP<br/>Welcome & Progress Emails"]

  UI -- "instant read" --> MDX
  UI -- "sign up / OTP reset" --> Auth
  UI -- "Bearer JWT + JSON" --> API
  API -- "verify JWT" --> Auth
  API -- "query / mutate" --> DB
  API -- "onboarding mail" --> Mail
```

| Security Layer | Implementation |
| --- | --- |
| **Session Auth** | Supabase JWTs verified via JWKS (`RS256` / `ES256`) or symmetric secret |
| **Learner Routes** | `authMiddleware` checks `Authorization: Bearer <token>` |
| **Admin RBAC** | `adminMiddleware` requires `app_metadata.role === "admin"` |
| **Input Validation** | Zod schemas enforce request shapes on every mutation |
| **Database Isolation** | PostgreSQL Row-Level Security across user progress, notes & certificates |
| **HTTP Hardening** | Helmet, HTTPS enforcement, strict CSP in [`frontend/vercel.json`](frontend/vercel.json), CORS allowlist & rate limits |

Further reading: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/ADMIN_DESIGN.md`](docs/ADMIN_DESIGN.md)

<details>
<summary><strong>Repository Structure</strong></summary>

<br />

```text
.
├── frontend/
│   ├── content/
│   │   ├── lessons/            # 39 bundled MDX lessons
│   │   └── curriculum.json     # Canonical 10 modules + interactive challenges
│   ├── public/videos/          # Walkthrough MP4, poster image & WebVTT captions
│   ├── components/             # Landing sections, OTP auth forms, headers/footer, UI primitives
│   ├── src/
│   │   ├── components/         # Layouts, MobileBottomNav, diagrams & ChallengeRunner
│   │   ├── pages/              # Home, Learn, Curriculum, Dashboard, Profile, Auth & Admin console
│   │   └── globals.css         # White/soft-blue Light & Dark tokens, typography & keyframes
│   ├── lib/                    # API client, AuthContext, XP & lesson helpers
│   ├── scripts/seed.mjs        # Syncs curriculum & badges to Supabase
│   └── vercel.json             # SPA rewrites & security headers
├── backend/
│   ├── src/
│   │   ├── load-balancer.ts    # Worker balancer + shared sliding-window rate limiter
│   │   ├── middleware/         # Auth, admin gate, HTTPS enforcement, Zod validation
│   │   ├── routes/             # health, auth, users, modules, lessons, progress, challenges, admin
│   │   └── services/           # Business logic, Supabase integration & SMTP onboarding emails
│   └── tests/                  # Node test suite (28 unit & integration tests)
├── supabase/schema.sql         # Tables, triggers & RLS policies
├── docs/                       # Architecture, Design & Admin documentation
├── .github/                    # Assets, CI workflow, PR & issue templates
└── render.yaml                 # Render API blueprint
```

</details>

---

## Scripts

| Command | Scope | Description |
| --- | --- | --- |
| `npm run dev` | Root | Run Vite frontend (`:3000`) and Express API (`:3001`) concurrently |
| `npm run typecheck` | All | Run `tsc --noEmit` across frontend and backend workspaces |
| `npm run lint` | Frontend | Run ESLint across `@os-learn/frontend` |
| `npm test` | Backend | Run the 28-test unit & integration suite |
| `npm run build:all` | Root | Build production frontend (`tsc -b && vite build`) and backend (`tsc`) |
| `npm run db:seed` | Root | Seed bundled modules, lessons, challenges, and badges into Supabase |

---

## API & Rate Limits

| Tier | Representative Endpoints | Access |
| --- | --- | --- |
| **Public** | `/api/health`, `/api/modules`, `/api/lessons` | Open |
| **Learner** | `/api/progress`, `/api/challenges`, `/api/badges`, `/api/certifications`, `/api/dashboard`, `/api/users/me` | Bearer JWT |
| **Admin** | `/api/admin/*`, curriculum mutations | `app_metadata.role === "admin"` |

<details>
<summary><strong>Load Balancing & Rate-Limit Buckets</strong></summary>

<br />

The API runs an HTTP load balancer on `PORT` (default `3001`) distributing requests across `WEB_CONCURRENCY` Express workers with least-active-connections balancing and a shared sliding-window rate limiter:

| Bucket | Default Limit / Min | Scope |
| --- | :-: | --- |
| `global` | `300` | Standard authenticated reads |
| `auth` | `30` | `/api/auth/*`, `/api/presence/*`, and unauthenticated `/api/admin/*` probes |
| `write` | `60` | Challenge submissions & progress mutations |
| `health` | `120` | `/api/health` |

</details>

---

## Deployment

### Frontend — Vercel

[`frontend/vercel.json`](frontend/vercel.json) configures workspace builds, SPA rewrites, and security headers. Set the Vercel **Root Directory** to `frontend` and add:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=https://your-api.example.com
```

### API — Render

Deploy via [`render.yaml`](render.yaml):

| Setting | Value |
| --- | --- |
| **Install** | `npm ci --include=dev` |
| **Build** | `npm run build --workspace @os-learn/backend` |
| **Start** | `npm run start --workspace @os-learn/backend` |
| **Health Check** | `/api/health` |

Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGINS`, `APP_URL`, and optional `SMTP_*` variables in Render.

#### Keep-Warm Schedule

[`.github/workflows/keep-warm.yml`](.github/workflows/keep-warm.yml) sends an external `GET /api/health` request every **2 hours** (`0 */2 * * *`) with cold-start retry handling (`--max-time 75 --retry 2`). Each ping wakes the Render service and issues the lightweight Supabase `modules` query so your free-tier database stays active while keeping Render workspace hours well below the 750h/month cap.

- **Custom Render URL**: Set `RENDER_HEALTH_URL` under **Settings → Secrets and variables → Actions → Variables** if your Render service URL differs from `https://os-learn-api.onrender.com/api/health`.
- **Zero cold starts (optional)**: Render's free tier sleeps after **15 minutes** of idle time; switch the cron or add an external monitor (UptimeRobot / Better Stack) at a 10–14 minute interval if you need continuous uptime.

---

## Contributing

Contributions make **OS.learn** stronger for every learner — from fixing a typo to adding kernel diagrams, challenges, or full features.

| Resource | What's Inside |
| --- | --- |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Setup instructions, MDX & challenge schemas, branch/commit conventions & CI checks |
| [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Community behavior standards |
| [Open Issues](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues) | Report bugs or propose features using our templates |
| [Good First Issues](https://github.com/JEEVANANTHAMP12/OperatingSystemweb/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) | Great entry points for first-time contributors |

All pull requests are verified by CI (`npm run typecheck`, `npm run lint`, `npm test`, and `npm run build:all`).

## Security

Found a vulnerability? Please report it responsibly by following [`SECURITY.md`](SECURITY.md) — never open a public issue for security bugs.

---

<div align="center">

**If OS.learn helped you understand the kernel, consider giving it a ⭐ on GitHub.**

[Live App](https://operatingsystemcource.vercel.app) &bull; [Contribute](CONTRIBUTING.md) &bull; [Star on GitHub](https://github.com/JEEVANANTHAMP12/OperatingSystemweb) &bull; [Back to Top](#oslearn)

<sub>Built with TypeScript, React, and systems curiosity.</sub>

</div>
