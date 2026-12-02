# OS Learn

**Learn Operating Systems Completely - Free.**

A free, code-first operating systems course. This is an npm-workspaces monorepo with a
Next.js 15 frontend, a NestJS API, and Supabase for PostgreSQL and authentication.

## Features

- Email + password accounts and Google OAuth via Supabase Auth
- Register and login pages with inline validation, confirmation messaging, and
  friendly errors
- Protected `/dashboard` and `/learn` routes with `callbackUrl` return-to support
- Database-backed curriculum: modules, lessons, and per-user progress
- NestJS modules for auth, users, modules, lessons, and progress, with guarded CRUD for
  curriculum content and per-user progress tracking
- Admin-only curriculum writes, verified from Supabase `app_metadata.role`
- Free forever — no billing, no upsell

## Architecture

```text
Browser
  │
  ├── Supabase Auth (email/password, Google OAuth)
  │
  └── Next.js 15 frontend (Vercel)
        │  server-side fetch + Bearer <Supabase access token>
        ▼
      NestJS API (Railway / Render)
        │  anon + token-scoped + service-role clients
        ▼
      Supabase PostgreSQL (RLS enforced)
```

- Supabase Auth issues the session and access token. The Next.js app keeps the
  session in cookies using `@supabase/ssr`.
- Next.js Server Components and Actions forward the access token to the NestJS API.
- NestJS verifies the Supabase JWT (through the project JWKS endpoint by default) and
  uses a server-only Supabase client for database queries.
- Supabase Row Level Security still protects all direct client access. The API adds an
  explicit authentication boundary for server data access.

## Repository layout

```text
.
├── frontend/                  # Next.js 15 app (Vercel)
│   ├── app/
│   │   ├── (auth)/            # login + register
│   │   ├── auth/callback/     # Supabase OAuth / email PKCE callback
│   │   ├── dashboard/         # auth-guarded dashboard
│   │   └── learn/             # auth-guarded curriculum + lessons
│   ├── components/            # landing, auth, lesson, and UI components
│   ├── content/lessons/       # MDX lessons used as the seed source
│   ├── lib/
│   │   ├── api.ts             # low-level server-side NestJS API client
│   │   ├── api-service.ts     # typed modules/lessons/progress/profile service
│   │   ├── supabase/          # browser, server, and middleware clients
│   │   └── auth.ts            # current user, token, and profile helpers
│   ├── scripts/seed.mjs       # seeds modules/lessons from the MDX files
│   └── middleware.ts          # refreshes the session + protects routes
├── backend/                   # NestJS API (Railway / Render)
│   └── src/
│       ├── auth/              # Supabase JWT validation + /auth/me
│       ├── users/             # /users/me profile read + update
│       ├── modules/           # public reads + admin CRUD for OS topics
│       ├── lessons/           # public reads + admin CRUD for lessons
│       ├── progress/          # authenticated progress tracking
│       ├── common/            # guards, decorators, shared types
│       └── supabase/          # anon, user-scoped, and service-role clients
├── supabase/
│   └── schema.sql             # tables, triggers, grants, and RLS policies
├── railway.toml               # Railway backend deployment config
├── render.yaml                # Render backend deployment config
├── backend/.env               # API secrets (gitignored)
├── frontend/.env.local        # public frontend config (gitignored)
└── package.json               # workspace root + scripts
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19 |
| Backend | NestJS 11 (Node.js + TypeScript) |
| Language | TypeScript throughout |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Auth | Supabase Auth (`@supabase/ssr`) |
| Database | Supabase PostgreSQL with Row Level Security |
| Content | MDX stored in PostgreSQL, rendered with `next-mdx-remote` |

## Getting started

Use Node.js 22 LTS. The repository includes `.nvmrc`; run `nvm use` if you use nvm.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Local development uses two env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Create a project at [supabase.com](https://supabase.com), then copy the values from
**Project settings → API**.

`backend/.env` (server-only):

```bash
SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
SUPABASE_ANON_KEY="YOUR-ANON-PUBLIC-KEY"
SUPABASE_SERVICE_ROLE_KEY="YOUR-SERVICE-ROLE-SECRET"

PORT=3001
CORS_ORIGINS="http://localhost:3000,http://localhost:3100"
```

`frontend/.env.local` (public, browser-safe):

```bash
NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR-ANON-PUBLIC-KEY"
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

`SUPABASE_SERVICE_ROLE_KEY` is server-only. It is used by the NestJS API and the seed
script, and must never be exposed to the browser or committed.

The backend reads `backend/.env`; the Next.js app reads `frontend/.env.local`. `npm run
db:seed` loads `backend/.env` automatically, so it can use the service-role key without
copying it into the frontend.

JWT verification uses the Supabase project's JWKS endpoint by default. If your project
uses the legacy symmetric JWT secret, set `SUPABASE_JWT_SECRET` in `backend/.env`
instead.

Optionally set `NEXT_PUBLIC_SITE_URL` in `frontend/.env.local` to pin OAuth and
email-confirmation redirects to a specific origin. When unset, the app uses the request
origin.

### 3. Apply the database schema

Open the **SQL editor** in your Supabase dashboard, paste the contents of
[`supabase/schema.sql`](supabase/schema.sql), and run it.

This creates `profiles`, `modules`, `lessons`, and `progress`, enables Row Level
Security, and adds an `auth.users` trigger that creates a profile on signup.

### 4. Seed the curriculum

```bash
npm run db:seed
```

The script reads the MDX files in `frontend/content/lessons/`, upserts their modules
and lessons (matching on `slug`), and keeps the lesson body in the `lessons.content`
column.

### 5. Configure Auth providers

In **Authentication → Providers**:

- **Email**: enabled by default. If email confirmation is on, new users see a "check
  your inbox" message after registering. If it is off, signup signs them in
  immediately.
- **Google** (optional): add your Google OAuth client ID and secret. In Google Cloud
  Console, add
  `https://YOUR-PROJECT.supabase.co/auth/v1/callback` as the authorized redirect URI.

In **Authentication → URL Configuration**, add your app callback URLs:

```text
http://localhost:3000/auth/callback
https://your-production-domain.com/auth/callback
```

### 6. Run the app

```bash
npm run dev
```

This starts both services, each reading its own env file:

- Next.js: [http://localhost:3000](http://localhost:3000) (`frontend/.env.local`)
- NestJS API: [http://localhost:3001/api](http://localhost:3001/api) (`backend/.env`)

Run either service on its own with `npm run dev:frontend` or `npm run dev:backend`.

## API

All routes are prefixed with `/api`.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API and Supabase configuration status |
| `GET` | `/auth/me` | Bearer token | Verified token claims for the current user |
| `GET` | `/users/me` | Bearer token | Current user's profile |
| `PATCH` | `/users/me` | Bearer token | Update `fullName` / `avatarUrl` |
| `GET` | `/modules` | Public | All modules in curriculum order |
| `GET` | `/modules/:id` | Public | A single module |
| `POST` | `/modules` | Admin | Create a module |
| `PATCH` | `/modules/:id` | Admin | Update a module |
| `DELETE` | `/modules/:id` | Admin | Delete a module |
| `GET` | `/lessons` | Public | All lessons (`?moduleId=` / `?moduleSlug=`) |
| `GET` | `/lessons/:slug` | Public | Full lesson plus its module |
| `POST` | `/lessons` | Admin | Create a lesson |
| `PATCH` | `/lessons/:id` | Admin | Update a lesson |
| `DELETE` | `/lessons/:id` | Admin | Delete a lesson |
| `GET` | `/progress` | Bearer token | Current user's progress rows |
| `PUT` | `/progress/:lessonId` | Bearer token | Set `{ "completed": true \| false }` |

Protected routes expect `Authorization: Bearer <Supabase access token>`. The Next.js
server obtains the token from the cookie session and forwards it; the browser never
calls the API with the service-role key. Progress reads and writes use a token-scoped
Supabase client, so the database RLS policies enforce ownership even if the API is
called directly.

Curriculum writes require a Supabase user whose `app_metadata` contains
`{ "role": "admin" }` (or `{ "roles": ["admin"] }`). Set this from the Supabase
dashboard or the Admin API; the service-role key is only used server-side after the
guard has verified the caller.

Without Supabase credentials the API still boots. `/api/health` reports
`supabaseConfigured: false`, module/lesson requests return `503`, and protected routes
return `503` until authentication is configured.

## Scripts (run from the repo root)

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js and NestJS dev servers |
| `npm run dev:frontend` | Start only the Next.js dev server |
| `npm run dev:backend` | Start only the NestJS dev server |
| `npm run build` | Production build of the frontend |
| `npm run build:frontend` | Production build of the frontend |
| `npm run build:backend` | Production build of the backend |
| `npm run build:all` | Build both workspaces |
| `npm run start` | Start the production frontend |
| `npm run start:frontend` | Start the production frontend |
| `npm run start:backend` | Start the production API |
| `npm run lint` | ESLint (frontend) |
| `npm run typecheck` | TypeScript check across both workspaces |
| `npm run db:seed` | Upsert modules and lessons from the MDX source |

The frontend and backend read their own env files in local development. `db:seed` uses
`dotenv-cli` to load `backend/.env`, so the service-role key stays out of the frontend.
Deployment scripts read environment variables from the platform.

## Authentication and access

| Route | Access |
| --- | --- |
| `/` | Public |
| `/login`, `/register` | Public (signed-in users are redirected to `/dashboard`) |
| `/auth/callback` | Public PKCE exchange endpoint |
| `/dashboard`, `/learn`, `/learn/[slug]` | Signed in only |

- Sessions are cookie-based and refreshed on every request by
  `frontend/middleware.ts` using `@supabase/ssr`.
- Protected routes redirect to `/login?callbackUrl=...`. A successful sign-in returns
  the user to the original page, defaulting to `/dashboard`.
- `profiles` rows are created automatically by a database trigger from
  `auth.users`. Google's display name and avatar are copied into the profile.
- Progress is stored in `progress` with one row per user and lesson. RLS ensures users
  can only read or write their own rows.
- Google OAuth and email/password sign-ins for the same verified email resolve to the
  same Supabase user.

## Adding a lesson

1. Add an MDX file in `frontend/content/lessons/`, for example:

   ```mdx
   ---
   title: "Interrupts and Exceptions"
   description: "How the CPU hands control to the kernel."
   module: "Foundations"
   order: 7
   duration: "14 min"
   level: "Intermediate"
   ---

   ## Content starts here
   ```

2. Run `npm run db:seed`.

The slug is derived from the filename (the numeric prefix is removed). Existing lessons
are updated in place, and new modules are created automatically from the `module`
frontmatter value.

## Deploying the backend

Deploy the API to Railway or Render from the repository root. Both services include a
health check at `/api/health`.

### Railway

1. Create a Railway project from this repository. `railway.toml` sets the build and
   start commands.
2. Add these environment variables:

   ```text
   SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   CORS_ORIGINS=https://your-frontend-domain.com
   ```

3. Deploy and verify `https://your-api-domain.com/api/health`.
4. If your project uses the legacy symmetric JWT secret, add `SUPABASE_JWT_SECRET`.

### Render

1. Create a Blueprint from this repository, or a Web Service using `render.yaml`.
2. Add the same environment variables as above. `render.yaml` marks the secrets as
   unsynced, so fill them in the Render dashboard.
3. Deploy and verify the health check.

## Deploying the frontend to Vercel

1. Import the repository into Vercel.
2. Set the Vercel project Root Directory to `frontend`. If Vercel does not detect the
   npm workspace automatically, set the Install Command to `cd .. && npm ci` and the
   Build Command to `cd .. && npm run build:frontend`.
3. Add these environment variables:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   NEXT_PUBLIC_API_URL=https://your-api-domain.com
   NEXT_PUBLIC_SITE_URL=https://your-frontend-domain.com
   ```

   Add `API_URL` instead of `NEXT_PUBLIC_API_URL` if you want a server-only API
   override. Do not add `SUPABASE_SERVICE_ROLE_KEY` to Vercel.

4. Add the production `/auth/callback` URL to Supabase **URL Configuration** and to
   your Google OAuth client.
5. Deploy.

The frontend can build with placeholder Supabase values. Pages show a setup notice
until real credentials are provided, the API is reachable, and the schema is seeded.

## Architecture notes

- `frontend/lib/supabase/client.ts` is used in Client Components,
  `server.ts` in Server Components/actions/route handlers, and `middleware.ts` for
  session refresh and route protection.
- `frontend/lib/api.ts` is the low-level server-only fetch wrapper;
  `frontend/lib/api-service.ts` exposes typed modules, lessons, progress, and profile
  calls. It forwards the Supabase access token and never caches progress data.
- NestJS verifies tokens with `SUPABASE_JWT_SECRET` when set; otherwise it fetches
  signing keys from `https://<project>.supabase.co/auth/v1/.well-known/jwks.json`.
- The API uses the service-role key for curriculum writes and a token-scoped client for
  progress reads/writes, so RLS still verifies ownership. Every protected route derives
  the user ID from the verified JWT—not from request input.
- MDX files are the authoring source. The runtime renders the lesson body stored in
  PostgreSQL, so content can later be edited without a redeploy.
- Local dev uses `backend/.env` for the API and `frontend/.env.local` for the Next.js
  app. The seed script loads `backend/.env` so secrets stay server-side.

## Troubleshooting

- **"Unable to reach the API"** — start the NestJS service (`npm run dev:backend`) and
  confirm `NEXT_PUBLIC_API_URL` points at it.
- **API returns 503 for modules or lessons** — set `SUPABASE_URL` and
  `SUPABASE_ANON_KEY` on the API, then restart it.
- **Admin curriculum writes fail with 403** — add `{ "role": "admin" }` to the user's
  `app_metadata`; set `SUPABASE_SERVICE_ROLE_KEY` so the API can write.
- **API returns 503 for protected routes** — set `SUPABASE_URL` or
  `SUPABASE_JWT_SECRET` so the JWT guard can verify tokens.
- **`/api/health` shows `supabaseConfigured: false`** — the API is missing its Supabase
  URL or anon key. `serviceRoleConfigured: false` means curriculum writes are disabled.
- **Protected routes redirect to login with valid credentials** — confirm the Supabase
  URL and anon key are present at frontend build time, and that the auth callback URL
  is allow-listed in Supabase.

## License

MIT
