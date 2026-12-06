# Security Policy

## Reporting a Vulnerability

> [!CAUTION]
> **Do not** open a public GitHub issue for security vulnerabilities.

Please report security issues privately by emailing **`phonkbm@gmail.com`** with:
1. A clear description of the vulnerability and its potential impact.
2. Steps to reproduce or a minimal proof-of-concept.

We will acknowledge your report within **48 hours** and coordinate a fix before public disclosure.

---

## Security Controls

| Control | Implementation |
| --- | --- |
| **Authentication** | Supabase Auth issuing short-lived JWTs |
| **Token Verification** | `authMiddleware` validates bearer tokens on all user-scoped routes |
| **Role-Based Access** | `adminMiddleware` enforces `app_metadata.role === "admin"` on all admin mutations |
| **Input Validation** | Zod schemas validate request payloads before hitting service logic |
| **CORS Policy** | Explicit allowlist via `CORS_ORIGINS` with trailing-slash normalization in `backend/src/config.ts` |
| **Database RLS** | Row Level Security enabled on all 9 Supabase tables (`auth.uid()` owner policies) |
| **Client Keys** | Frontend uses only the public `anon` key; `service_role` is strictly server-side |

> [!WARNING]
> Never commit `.env` or `.env.local` files. `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_JWT_SECRET` must remain strictly server-side.
