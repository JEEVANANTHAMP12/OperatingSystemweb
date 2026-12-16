# OS.learn — Design & Architecture

> [!NOTE]
> Comprehensive design system and technical architecture reference for the **OS.learn** platform (Vite + React 19 + TypeScript SPA & Express + Supabase backend).

---

## 1. Visual Design System

### Typography & Tokens
- **Font Family**: `Geist` (sans-serif) & `Geist Mono` (monospace) loaded via Google Fonts in `frontend/index.html` and mapped to `--font-sans`, `--font-mono`, and `--font-heading` in `frontend/src/globals.css`.
- **Color System**: OKLCH-based light & dark theme tokens (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--accent`) managed by `ThemeProvider` (`frontend/components/theme-provider.tsx`) with `localStorage` persistence and `.dark` class toggling.
- **Animations**:
  - `animate-os-fade-up`: Smooth cubic-bezier entrance (`0.6s`)
  - `animate-os-fade-in`: Smooth opacity entrance
  - `animate-os-float`: Subtle floating terminal card badge (`7s infinite`)
  - `prefers-reduced-motion`: Disables animations automatically for accessibility

### Layout & Navigation
- **Landing Page (`/`)**: Full-viewport (`min-h-dvh`) hero with `SiteHeader` (shows `Learn`, `Curriculum`, `Dashboard`, profile pill, and `Sign out` only when authenticated; `Sign in` / `Get started` when logged out), interactive terminal preview, features grid, curriculum preview, CTA, and `SiteFooter`.
- **Post-Login Workspace (`/dashboard`, `/learn`, `/curriculum`, `/admin`, `/profile`)**:
  - Wrapped in `ProtectedLayout` (`frontend/src/components/ProtectedLayout.tsx`) with sticky `AppHeader` (`backdrop-blur-xl`), responsive mobile drawer, and **no footer** for a distraction-free learning experience.
- **Curriculum Page (`/curriculum`)**:
  - Learning Path hero, 4-column stats bar (Modules, Lessons, Progress %, XP), interactive `CurriculumAccordion` (`grid-rows-[1fr]`/`[0fr]` smooth expand/collapse), 3-column module cards, and `"View Progress →"` banner.
- **Lesson Reader (`/learn/:slug`)**:
  - Bundled Markdown rendering via `react-markdown` + `remark-gfm` + `rehype-slug` + `rehype-highlight`, ASCII architecture diagrams, and automatic `16:9` embedded YouTube walkthroughs (`frontend/components/mdx-content.tsx`).

---

## 2. System Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 + Vite SPA)"]
  LocalContent["Bundled .mdx Lessons (import.meta.glob)"]
  SupabaseAuth["Supabase Auth (JWT)"]
  API["Express API (/api/*)"]
  SupabaseDB["Supabase PostgreSQL"]

  Browser -- "Instant local read" --> LocalContent
  Browser -- "Sign in / Sign up" --> SupabaseAuth
  Browser -- "Progress, Profile, Admin (Bearer JWT)" --> API
  API -- "Verify JWT (JWKS / Secret)" --> SupabaseAuth
  API -- "Query / Mutate" --> SupabaseDB
```

---

## 3. Routing & Role-Based Access

| Route | Access | Component |
| --- | --- | --- |
| `/` | Public | `HomePage` |
| `/login`, `/register` | Public (redirects if signed in) | `AuthLayout` (`LoginPage`, `RegisterPage`) |
| `/auth/callback` | Public | `AuthCallbackPage` |
| `/dashboard` | Authenticated Learner | `DashboardPage` |
| `/learn`, `/learn/:slug` | Authenticated Learner | `LearnPage` |
| `/curriculum` | Authenticated Learner | `CurriculumPage` |
| `/challenge/:slug` | Authenticated Learner | `ChallengeRunner` |
| `/profile` | Authenticated | `ProfilePage` |
| `/admin/*` | Admin (`app_metadata.role === "admin"`) | `AdminOnlyLayout` |

---

## 4. Bundled Content & API Layer

- **Zero-Latency Lessons**: `frontend/lib/local-curriculum.ts` bundles all 10 modules (defined in `frontend/content/curriculum.json`) and 39 lessons (`frontend/content/lessons/*.mdx`) directly into the frontend build via Vite's `import.meta.glob(..., { eager: true, query: "?raw" })`.
- **Backend API (`backend/src/`)**: Express REST API handling `/api/health`, `/api/auth/me`, `/api/users/me`, `/api/modules`, `/api/lessons`, `/api/progress`, `/api/dashboard`, `/api/challenges`, `/api/certifications`, `/api/badges`, `/api/presence/heartbeat`, and `/api/admin/*`, with Zod validation, Supabase persistence, and normalized `CORS_ORIGINS`.
