<div align="center">

# OS.learn

**A modern, free, code-first Operating Systems learning platform.**  
From *"what is a kernel?"* to reasoning about schedulers, page tables, file systems, concurrency, and container isolation.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20DB-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

[Live App](https://operatingsystemcource.vercel.app) · [Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

</div>

---

## Highlights



| Feature | Description |
| --- | --- |
| **6 Core OS Modules** | Foundations, Processes & Scheduling, Memory Management, Storage & File Systems, Concurrency, and Networking & Isolation. |
| **Interactive Curriculum** | Dedicated `/curriculum` Learning Path with animated accordion, progress bars, XP, and difficulty badges. |
| **Diagrams & Videos** | Built-in architecture/state diagrams and responsive embedded YouTube walkthroughs inside every lesson. |
| **Admin Console (`/admin`)** | Admin-only ops console for users, analytics, and system health; curriculum stays code-defined. |
| **Modern UI** | Tailwind CSS v4, shadcn/ui, light/dark themes, and smooth CSS transitions. |

---

## Quick Start

> [!IMPORTANT]
> Requires **Node.js 22+** and a configured [Supabase](https://supabase.com) project.

```bash
# 1. Install all workspace dependencies
npm install

# 2. Start both frontend (http://localhost:3000) and backend (http://localhost:3001)
npm run dev
```

<details>
<summary><strong>Environment Variables (Click to expand)</strong></summary>

#### `frontend/.env.local`
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:3001
```

> [!TIP]
> The legacy `NEXT_PUBLIC_*` names are still accepted as fallbacks, but local
> config uses `VITE_*` only.

#### `backend/.env`
```env
PORT=3001
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CORS_ORIGINS=http://localhost:3000
```

</details>

---

## Scripts

| Command | Workspace | Description |
| --- | --- | --- |
| `npm run dev` | Root | Run frontend and backend concurrently |
| `npm run build` | Frontend | Type-check (`tsc -b`) and build Vite SPA (`frontend/dist`) |
| `npm run build:backend` | Backend | Compile Express API (`backend/dist`) |
| `npm run typecheck` | All | Run `tsc --noEmit` across all workspaces |
| `npm run lint` | Frontend | Run ESLint |

---

## Rate limits & load balancing

The Express API starts a tiny built-in load balancer on `PORT` (default `3001`).
It distributes requests to `WEB_CONCURRENCY` private Express workers using a
least-active-connections policy, and owns a **shared** sliding-window rate
limiter so limits apply across all workers.

| Bucket | Default limit / minute | Applies to |
| --- | --- | --- |
| `global` | 300 | ordinary authenticated reads |
| `auth` | 30 | `/api/auth/*`, `/api/presence/*` |
| `write` | 60 | challenge attempts and mutations |
| `health` | 120 | `/api/health` |

Limits are keyed per authenticated user (from the bearer token) and fall back
to the client IP for public requests. Verified admins bypass all limits, and
`/api/admin/*` is also unconditionally exempt (no rate-limit headers). Every other response carries
`RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset`; a blocked request
gets `429` with `Retry-After`. The frontend surfaces that message and retry hint
through `ApiError.retryAfterSeconds`.

Tune it in `backend/.env`:

```env
WEB_CONCURRENCY=2
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_GLOBAL=300
RATE_LIMIT_AUTH=30
RATE_LIMIT_WRITE=60
RATE_LIMIT_HEALTH=120
```
