# System Architecture

> [!NOTE]
> OS.learn is a TypeScript monorepo split into `@os-learn/frontend` (Vite + React 19 SPA) and `@os-learn/backend` (Express REST API), backed by Supabase Auth and PostgreSQL.

## Request & Auth Flow

```mermaid
flowchart LR
  Browser["Browser (React 19 + Vite SPA)"]
  SupabaseAuth["Supabase Auth (JWT)"]
  API["Express API (/api/*)"]
  SupabaseDB["Supabase PostgreSQL"]

  Browser -- "Sign in / Sign up" --> SupabaseAuth
  Browser -- "Bearer JWT + JSON" --> API
  API -- "Verify JWT (JWKS / Secret)" --> SupabaseAuth
  API -- "Query / Mutate" --> SupabaseDB
```

---

## Workspace Map

<details>
<summary><strong>Directory Layout (Click to expand)</strong></summary>

```text
.
├── .github/                        # PR & Issue templates, CODEOWNERS
├── frontend/
│   ├── src/
│   │   ├── App.tsx                 # React Router routes & protected layouts
│   │   ├── pages/                  # Home, Curriculum, Learn, Dashboard, Admin, Profile
│   │   └── components/             # CurriculumAccordion, ChallengeRunner, Learn, Admin
│   ├── components/                 # Shared UI (SiteHeader, AppHeader, Auth forms, shadcn/ui)
│   ├── content/                    # curriculum.json + 39 OS lesson Markdown files (10 modules)
│   └── lib/                        # api.ts, api-service.ts, auth-context.tsx, xp.ts, supabase/
└── backend/
    └── src/
        ├── app.ts                  # Express app, CORS, route mounting
        ├── config.ts               # Env config & CORS origin normalization
        ├── middleware/             # authMiddleware, adminMiddleware, Zod validate()
        ├── routes/                 # health, auth, users, modules, lessons, progress, challenges, badges
        └── services/               # Business logic & Supabase integration
```

</details>

---

## Security & RBAC

| Layer | Mechanism | Details |
| --- | --- | --- |
| **Session** | Supabase Auth | Short-lived JWTs managed in `frontend/lib/auth-context.tsx` |
| **User Routes** | `authMiddleware` | Verifies `Authorization: Bearer <token>` via JWKS / JWT secret |
| **Admin Routes** | `adminMiddleware` | Enforces `app_metadata.role === "admin"` on `POST`/`PATCH`/`DELETE` |
| **Validation** | `validate(schema)` | Zod request body validation on all mutation endpoints |

---

## API Surface

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Service & database health check |
| `GET /api/modules` | Public | List ordered curriculum modules |
| `GET /api/lessons` | Public | List lessons (`GET /api/lessons/:slug` for full content) |
| `GET /api/progress` | User | Fetch user's completed lessons |
| `PUT /api/progress/:lessonId` | User | Mark a lesson complete or incomplete (auto-checks badges/certs) |
| `GET /api/dashboard` | User | Fetch aggregated learner stats, modules, and activity |
| `GET /api/challenges` | Public | List challenges (`GET /api/challenges/lesson/:lessonId` by lesson) |
| `POST /api/challenges/:id/attempt` | User | Submit and score a challenge attempt |
| `GET /api/certifications` | User | List earned certifications (`POST` to claim, `GET /verify/:code` public) |
| `GET /api/badges` | Public | List badges (`GET /api/badges/user` for earned badges) |
| `GET /api/users/me` | User | Fetch or update current user's profile |
| `GET / PATCH /api/admin/*` | Admin | Operations overview, users/roles, analytics, and system logs |
