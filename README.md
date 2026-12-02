# OS Learn

**Learn Operating Systems Completely - Free.**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![NestJS](https://img.shields.io/badge/NestJS-11-e91e63?logo=nestjs&logoColor=white)](https://nestjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

A free, code-first operating systems course. Next.js 15 frontend, NestJS backend, and
Supabase for PostgreSQL and authentication — with real, database-backed progress
tracking.

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [API](#api)
- [Scripts](#scripts)
- [Authentication and access](#authentication-and-access)
- [Adding a lesson](#adding-a-lesson)
- [Deploying](#deploying)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Overview

Learn operating systems completely — for free. The platform covers process scheduling,
memory management, virtual memory, storage, file systems, concurrency, networking, and
security through hands-on lessons, and tracks real per-user progress end to end.

The stack:

- **Frontend** — Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 +
  shadcn/ui
- **Backend** — NestJS 11 + TypeScript, with a modular API (auth, users, modules, lessons,
  progress)
- **Database** — Supabase PostgreSQL with Row Level Security
- **Auth** — Supabase Auth (email/password + Google OAuth)

## Features

- Email + password accounts and Google OAuth via Supabase Auth
- Register and login pages with inline validation, confirmation messaging, and friendly
  errors
- Protected `/dashboard` and `/learn` routes with `callbackUrl` return-to support
- Database-backed curriculum: modules, lessons, and per-user progress
- NestJS modules for auth, users, modules, lessons, and progress, with guarded CRUD for
  curriculum content and per-user progress tracking
- Admin-only curriculum writes, verified from Supabase `app_metadata.role`
- Free forever — no billing, no upsell

## Architecture

```mermaid
flowchart TD
    Browser["Browser"]
    Auth["Supabase Auth<br/>(email / Google)"]
    FE["Next.js 15 frontend<br/>(Vercel)"]
    API["NestJS API<br/>(Railway / Render)"]
    DB[("Supabase PostgreSQL<br/>(RLS enforced)")]

    Browser --> Auth
    Browser -->|"server-side fetch + Bearer token"| FE
    FE -->|"JWT verification + queries"| API
    API -->|"anon / token-scoped / service-role clients"| DB
```

- Supabase Auth issues the session and access token; the Next.js app keeps the session
  in cookies via `@supabase/ssr`.
- Next.js Server Components and Actions forward the access token to the NestJS API.
- NestJS verifies the Supabase JWT (JWKS by default, or `SUPABASE_JWT_SECRET`) and queries
  the database through its own clients.
- Supabase RLS still protects all direct client access; the API adds an explicit
  authentication boundary for server-side data access.

## Tech stack

| Layer    | Choice                                              |
| -------- | --------------------------------------------------- |
| Frontend | Next.js 15 (App Router), React 19, Tailwind v4, shadcn/ui |
| Backend  | NestJS 11, Express, TypeScript                    |
| Auth     | Supabase Auth with `@supabase/ssr`                |
| Database | Supabase PostgreSQL with Row Level Security     |
| Content  | MDX authored in the repo, stored in PostgreSQL   |

## Repository layout

```text
.
├── frontend/                  # Next.js 15 app (Vercel)
│   ├── app/                   # routes (auth, dashboard, learn, callback)
│   ├── components/            # landing, auth, lesson, UI components
│   ├── content/lessons/       # MDX lessons used as the seed source
│   ├── lib/                   # supabase clients, API client, API service, auth helpers
│   ├── scripts/seed.mjs       # seeds modules/lessons from the MDX files
│   └── middleware.ts          # session refresh + route protection
├── backend/                   # NestJS API
│   └── src/                   # auth, users, modules, lessons, progress, common, supabase
├── supabase/
│   └── schema.sql             # tables, triggers, grants, and RLS policies
├── railway.toml               # Railway backend deploy config
├── render.yaml                # Render backend deploy config
└── package.json               # npm workspace root + scripts
```

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create local env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. Fill in your Supabase credentials (Project settings → API)

# 4. Apply the database schema
#    (paste supabase/schema.sql into the Supabase SQL editor)

# 5. Seed the curriculum
npm run db:seed

# 6. Run the app
npm run dev
```

- Next.js: <http://localhost:3000>
- NestJS API: <http://localhost:3001/api>
- API health: <http://localhost:3001/api/health>

See [Getting started](#getting-started) for the full walkthrough, including auth provider
setup and email/OAuth configuration.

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

Protected routes expect `Authorization: Bearer <Supabase access token>`. Progress uses a
token-scoped Supabase client so RLS still enforces ownership.

## Scripts (repo root)

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js and NestJS dev servers |
| `npm run dev:frontend` | Start only the Next.js dev server |
| `npm run dev:backend` | Start only the NestJS dev server |
| `npm run build:all` | Build frontend + backend |
| `npm run start:backend` | Start the production API |
| `npm run start:frontend` | Start the production frontend |
| `npm run typecheck` | TypeScript check across both workspaces |
| `npm run lint` | ESLint (frontend) |
| `npm run db:seed` | Upsert modules and lessons from the MDX source |

## Authentication and access

| Route | Access |
| --- | --- |
| `/` | Public |
| `/login`, `/register` | Public (signed-in users are redirected to `/dashboard`) |
| `/auth/callback` | Public PKCE exchange endpoint |
| `/dashboard`, `/learn`, `/learn/[slug]` | Signed in only |

- Sessions are cookie-based and refreshed by `frontend/middleware.ts` via `@supabase/ssr`.
- Protected routes redirect to `/login?callbackUrl=...`; successful sign-in returns to the
  original page, defaulting to `/dashboard`.
- Progress is stored per user + lesson; users can only read or write their own rows.

## Adding a lesson

1. Add an MDX file in `frontend/content/lessons/`.
2. Run `npm run db:seed`.

The slug is derived from the filename (numeric prefix removed); existing lessons are
updated in place and new modules are created from the frontmatter `module` value.

## Deploying

- **Backend** — [Railway](railway.toml) or [Render](render.yaml); health check at
  `/api/health`.
- **Frontend** — Vercel; set `NEXT_PUBLIC_SUPABASE_*`, `NEXT_PUBLIC_API_URL`,
  `NEXT_PUBLIC_SITE_URL`, and do not add `SUPABASE_SERVICE_ROLE_KEY`.

## Troubleshooting

- **API returns 503** for modules/lessons — set `SUPABASE_URL` + `SUPABASE_ANON_KEY`.
- **Protected routes return 503** — set `SUPABASE_URL` or `SUPABASE_JWT_SECRET`.
- **Admin writes return 403** — set the user's `app_metadata` to `{ "role": "admin" }`.
- **Protected routes redirect with valid credentials** — confirm frontend Supabase vars at
  build time and the `/auth/callback` allow-list.

## License

MIT
