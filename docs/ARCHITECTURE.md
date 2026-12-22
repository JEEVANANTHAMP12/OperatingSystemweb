# OSLearn — System Architecture

OSLearn is a two-workspace TypeScript monorepo:

- **`@os-learn/frontend`** — React 19 + Vite SPA deployed to Vercel (`frontend/`).
- **`@os-learn/backend`** — Hono API running on Cloudflare Workers (`backend/src/worker.ts` & `backend/src/worker/app.ts`), with a local Node entrypoint in `backend/src/index.ts`.
- **Supabase** — PostgreSQL (with Row-Level Security), Auth (JWTs), and Storage (WebP user avatars).

---

## 1. Runtime Topology

```mermaid
flowchart LR
  User["Browser (React 19 + Vite)"]
  Turnstile["Cloudflare Turnstile"]
  Vercel["Vercel Static Edge (SPA + CSP)"]
  Worker["Cloudflare Worker (Hono API)"]
  SupaAuth["Supabase Auth (JWT / JWKS)"]
  SupaDB["Supabase PostgreSQL (RLS)"]
  SupaStorage["Supabase Storage (Avatars)"]
  HIBP["HIBP k-Anonymity API"]
  Email["Resend / Apps Script Email"]

  User --> Vercel
  User -- "Bot check" --> Turnstile
  User -- "Sign in / Sign up" --> SupaAuth
  User -- "Avatar upload (WebP)" --> SupaStorage
  User -- "Bearer JWT + JSON" --> Worker
  Worker -- "Verify RS256/HS256 JWT" --> SupaAuth
  Worker -- "User-scoped / Admin queries" --> SupaDB
  Worker -- "5-char SHA-1 prefix" --> HIBP
  Worker -- "Async waitUntil()" --> Email
```

### Why this split exists
- **Zero `node:fs` at runtime on Workers:** All 10 modules, 39 lessons, 12 challenges, and 5 badges are compiled at build time into `backend/src/data/content-bundle.generated.ts` via `backend/scripts/bundle-content.mjs`.
- **Edge-first security:** Body size caps (`256 KB`), strict CORS allowlist, HTTPS enforcement, HIBP password-breach proxying, and native Cloudflare rate-limit bindings run directly at the Worker edge before touching Supabase.
- **Non-blocking emails:** Welcome, first-progress, and admin emails run through `ctx.executionCtx.waitUntil(...)` so API responses stay fast even when SMTP/HTTP email providers are slow.

---

## 2. Content Pipeline

Lessons live once as source-of-truth Markdown/MDX files under `frontend/content/`.

```mermaid
flowchart LR
  MDX["frontend/content/lessons/*.mdx\n+ curriculum.json"]
  Script["backend/scripts/bundle-content.mjs"]
  Manifest["backend/src/data/challenges-manifest.json"]
  Bundle["backend/src/data/content-bundle.generated.ts"]
  Worker["Cloudflare Worker API"]
  Reader["LearnPage.tsx\n(ReactMarkdown + GFM + rehypeCHighlight)"]

  MDX --> Script
  Manifest --> Script
  Script --> Bundle
  Bundle --> Worker
  Worker -- "GET /api/lessons/:slug" --> Reader
```

Whenever a lesson is added or edited, regenerate the bundle before deploying:

```bash
npm run generate:content --workspace @os-learn/backend
```

---

## 3. Repository Layout

```text
.
├── frontend/
│   ├── components/
│   │   ├── brand-logo.tsx            # Shared OSLearn mark & wordmark
│   │   ├── account-menu.tsx          # User dropdown & sign-out
│   │   ├── mobile-nav-sheet.tsx      # Slide-over mobile navigation
│   │   ├── mdx-content.tsx           # Custom markdown renderers (video, links)
│   │   ├── theme-provider.tsx        # Light/dark theme state
│   │   ├── cookie-consent.tsx        # Consent banner & preferences
│   │   └── auth/                     # Turnstile widget, password & auth forms
│   ├── content/
│   │   ├── curriculum.json           # Canonical 10-module definitions
│   │   └── lessons/                  # 39 .mdx lessons (Teacher's Brief + Deep Dive + Labs)
│   ├── lib/
│   │   ├── api.ts, api-service.ts    # Typed API client & bearer token forwarding
│   │   ├── auth-context.tsx          # Session lifecycle & profile hydration
│   │   ├── avatar-upload.ts          # Client-side WebP crop/upload pipeline
│   │   ├── pwned-password.ts         # k-anonymity SHA-1 prefix check
│   │   ├── rehype-c-highlight.ts     # Lightweight C syntax highlighter
│   │   ├── turnstile.ts              # Turnstile status helpers
│   │   └── xp.ts                     # XP & level math
│   ├── public/                       # favicon.svg, favicon.ico, apple-touch-icon.png, og-image.png
│   └── src/
│       ├── App.tsx                   # Lazy-loaded routes, error boundary, role guards
│       ├── globals.css               # Design tokens & animation rules
│       ├── components/
│       │   ├── ProtectedLayout.tsx   # Learner shell (header + bottom nav)
│       │   ├── AdminOnlyLayout.tsx   # Admin console shell
│       │   ├── landing/              # BlobCastLanding.tsx
│       │   └── profile/              # ProfileHero, ModuleProgressCard, CertificatesAndBadges,
│       │                             # CertificateShowcaseModal (3D preview + Canvas PNG export)
│       └── pages/                    # Home, Learn, Profile, Login, Register, AuthPages,
│                                     # Privacy, Cookies, Contributing, admin/*
├── backend/
│   ├── scripts/bundle-content.mjs    # Compiles curriculum + lessons into TS module
│   ├── src/
│   │   ├── worker.ts                 # Cloudflare Workers entrypoint
│   │   ├── worker/
│   │   │   ├── app.ts                # Hono router, middleware, rate limits, HIBP proxy
│   │   │   └── context.ts            # Per-isolate service wiring (DI)
│   │   ├── data/                     # content-bundle.generated.ts, challenges-manifest.json
│   │   ├── middleware/               # auth, admin RBAC, HTTPS enforcement, validation
│   │   ├── schemas/                  # Zod schemas for request params/bodies
│   │   └── services/                 # lessons, modules, progress, challenges, badges,
│   │                                 # certifications, email, admin, supabase, token-verifier
│   └── tests/                        # 12 Node test suites (44 tests)
└── supabase/                         # SQL schema migrations & RLS policies
```

---

## 4. Security & Request Pipeline

Every request hitting `backend/src/worker/app.ts` passes through strict layers in order:

1. **Request ID (`X-Request-Id`)** — Validates caller ID against `/^[A-Za-z0-9._-]{8,64}$/` or generates a new ID for structured logs.
2. **HTTPS Enforcement** — Redirects non-loopback HTTP `GET` requests (`301`) and rejects mutating HTTP calls (`426`); exempts `/health`, `/api/health`, and loopback hosts.
3. **Security Headers** — `secureHeaders()`, `Permissions-Policy`, and `Cache-Control: private` on user-scoped endpoints.
4. **Bearer-only CORS** — Explicit origin allowlist; preserves CORS headers on `429` rate-limit responses.
5. **Rate Limiting** — Native Cloudflare `ratelimit` bindings with stricter buckets on auth and `/api/certifications/verify/*`.
6. **Body Cap & Zod Validation** — Streams request bodies with a hard `256 KB` ceiling before parsing and validating with Zod schemas.
7. **JWT Verification (`token-verifier.ts`)** — Supports `RS256` via Supabase JWKS and `HS256` via JWT secret, strictly enforcing issuer and algorithm.
8. **Admin RBAC (`hasAdminRole`)** — Reads `app_metadata.role === "admin"` (never user-editable metadata) with a 60-second role cache and explicit invalidation on revocation.
9. **Password Breach Proxy** — `/api/security/pwned-range/:prefix` accepts only a 5-character hex SHA-1 prefix (`^[0-9A-Fa-f]{5}$`) and forwards to Have I Been Pwned with `Add-Padding`.

---

## 5. Certificate Generation & Verification Flow

```mermaid
sequenceDiagram
  participant L as Learner (ProfilePage)
  participant API as Worker API (/api/certifications)
  participant DB as Supabase PostgreSQL
  participant UI as CertificateShowcaseModal

  L->>API: POST /api/certifications { moduleSlug }
  API->>DB: Verify all module lessons completed
  DB-->>API: Progress confirmed
  API->>DB: Insert unique certificate_code (UUID)
  DB-->>API: Certification record
  API-->>L: { certification, created }
  L->>UI: Open 3D interactive diploma preview
  UI-->>L: Export 1600x1040 Canvas PNG / Print PDF / Copy ID
```

Public verification (`GET /api/certifications/verify/:code`) intentionally strips `user_id` so learners can share a certificate code without exposing account identifiers.

---

## 6. API Surface

| Endpoint | Auth | Notes |
| --- | --- | --- |
| `GET /api/health` | Public | Worker & Supabase health check |
| `GET /api/modules` | Public | Ordered curriculum modules (10) |
| `GET /api/lessons` | Public | Lesson summaries (`GET /api/lessons/:slug` for full MDX) |
| `GET /api/challenges` | Public | Challenge list (strips solutions & test cases) |
| `GET /api/challenges/lesson/:slug` | Public | Challenges attached to a lesson |
| `POST /api/challenges/:id/attempt` | User | Evaluates quiz, terminal, or code attempt |
| `GET /api/progress` | User | Completed lessons for authenticated user |
| `PUT /api/progress/:lessonId` | User | Mark complete/incomplete; triggers XP/badge checks |
| `GET /api/dashboard` | User | Aggregated stats, streak, modules, activity |
| `GET /api/badges`, `GET /api/badges/user` | Public / User | All badges & user's earned badges |
| `GET /api/certifications` | User | Earned module certificates |
| `POST /api/certifications` | User | Claim certificate after 100% module completion |
| `GET /api/certifications/verify/:code` | Public | Verify credential code (omits `user_id`) |
| `GET /api/security/pwned-range/:prefix` | Public | k-anonymity HIBP breach-range proxy |
| `POST /api/privacy/cookie-consent` | Public | Persist cookie consent preferences |
| `GET /api/auth/me`, `GET/PATCH /api/users/me` | User | Profile fetch & validated update |
| `GET/POST/PATCH /api/admin/*` | Admin | Overview, users/roles, analytics, emails, system logs |

---

## 7. Local Development & Verification

```bash
# Install workspace dependencies
npm install

# Regenerate backend curriculum bundle after editing lessons
npm run generate:content --workspace @os-learn/backend

# Run frontend + backend checks
npm test --workspace @os-learn/backend
npm run lint --workspace @os-learn/frontend
npm run build --workspace @os-learn/frontend
```
