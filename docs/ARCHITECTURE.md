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
│   │   ├── pages/                  # Home, Curriculum, Learn, Lesson, Dashboard, Admin, Profile
│   │   └── components/             # CurriculumAccordion, CurriculumMap, ChallengeRunner
│   ├── components/                 # Shared UI (SiteHeader, AppHeader, Auth forms, shadcn/ui)
│   ├── content/lessons/            # 6 core OS lesson Markdown files
│   └── lib/                        # api.ts, api-service.ts, auth-context.tsx, supabase/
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
| `PUT /api/progress/:lessonId` | User | Mark a lesson complete or incomplete |
| `GET /api/users/me` | User | Fetch or update current user's profile |
| `POST / PATCH / DELETE /api/modules\|lessons` | Admin | Manage curriculum content |
