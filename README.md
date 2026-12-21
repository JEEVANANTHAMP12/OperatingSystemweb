<div align="center">

<h1>OS.learn <small>(OS 101)</small></h1>

<p>
  <strong>An interactive operating systems course built from first principles.</strong><br />
  Short lessons, visual diagrams, real C code examples, hands-on challenges, and synced progress — free and open source.
</p>

<p>
  <a href="https://operatingsystemlearn.vercel.app">
    <img src="https://img.shields.io/badge/Live_App-OS.learn-58cc02?style=for-the-badge&logo=vercel&logoColor=white" alt="Live App" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/JEEVANANTHAMP12/OperatingSystemweb/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status" />
  </a>
  <a href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb/stargazers">
    <img src="https://img.shields.io/github/stars/JEEVANANTHAMP12/OperatingSystemweb?style=for-the-badge&logo=github&label=Stars&color=1f2a24" alt="GitHub Stars" />
  </a>
  <a href="CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-Welcome-2b6b00?style=for-the-badge" alt="PRs Welcome" />
  </a>
</p>

<p>
  <sub><strong>10 Modules</strong> &bull; <strong>39 Lessons</strong> &bull; <strong>12 Challenges</strong> &bull; <strong>5 Badges</strong> &bull; <strong>XP, Streaks &amp; Certificates</strong></sub>
</p>

<h4>
  <a href="#features">Features</a> &middot;
  <a href="#tech-stack">Stack</a> &middot;
  <a href="#curriculum">Curriculum</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#scripts">Scripts</a> &middot;
  <a href="CONTRIBUTING.md">Contribute</a> &middot;
  <a href="SECURITY.md">Security</a>
</h4>

</div>

---

## Features

- **Interactive Lesson Reader (`/learn`)** — Clean, distraction-free reader with a searchable sidebar, reading progress bar, interactive SVG diagrams, syntax-highlighted C examples, personal notes, and Previous / Next navigation.
- **Hands-On Practice & Progress** — Track completed lessons, solve interactive challenges, earn XP, level up, and keep daily study streaks going.
- **Learner Profile (`/profile`)** — Overview with level progress, study activity heatmap, click-to-resume module tracker, earned & locked badges, claimable module certificates, completed lesson history, and account settings.
- **Avatar Upload & Crop** — Built-in circular image cropper that automatically optimizes profile photos for crisp display and fast loading.
- **Modern Auth & Account Safety** — Clean sign-in, sign-up, and password reset flows with email OTP verification, strong password checks, and bot protection.
- **Light & Dark Mode** — Full theme support across reading, profile, and legal pages (`/privacy`, `/cookies`, `/contributing`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Motion |
| **Backend API** | TypeScript, Hono (Cloudflare Workers), Zod |
| **Database, Auth & Storage** | Supabase (PostgreSQL with Row-Level Security, Auth, Storage) |
| **Testing & CI** | Vitest, Node test runner, ESLint, GitHub Actions |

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

## Project Layout

```text
OperatingSystemweb/
├── frontend/     # React + Vite web application
├── backend/      # API server & bundled curriculum content
├── docs/         # Design and architecture notes
└── .github/      # CI checks and PR / issue templates
```

---

## Quick Start

### Prerequisites

- **Node.js `22+`** (matches [`.nvmrc`](.nvmrc))
- **npm `10+`**
- A **Supabase** project *(optional — only needed for auth, synced progress, and profile storage)*

### Run Locally

```bash
# 1. Clone and install dependencies
git clone https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
cd OperatingSystemweb
npm install
```

```bash
# 2a. macOS / Linux / Git Bash
cp frontend/.env.example frontend/.env.local
cp backend/.dev.vars.example backend/.dev.vars
```

```powershell
# 2b. Windows PowerShell
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item backend/.dev.vars.example backend/.dev.vars
```

Fill in the example env files with your own local project credentials, then start the app:

```bash
# 3. Start frontend and backend locally
npm run dev
```

| Service | Local URL |
| --- | --- |
| **Web App** | http://localhost:3000 |
| **API Server** | http://localhost:3001 |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run frontend and backend concurrently |
| `npm run typecheck` | Run TypeScript checks across workspaces |
| `npm run lint` | Run ESLint across the frontend |
| `npm test` | Run backend and frontend test suites |
| `npm run build:all` | Build production frontend and backend bundles |
| `npm run db:seed` | Seed curriculum modules, lessons, challenges, and badges |

---

## Contributing & Security

- Contributions are welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) or visit **`/contributing`** in the app.
- Please follow our [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Found a security issue? Please report it privately following [`SECURITY.md`](SECURITY.md) — never open a public issue.

<div align="center">

<sub>Built with TypeScript, React, and systems curiosity.</sub>

</div>
