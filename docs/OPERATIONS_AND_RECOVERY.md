# Operations & Disaster Recovery Runbook

## 1. Database Migrations

Schema changes are tracked as timestamped SQL files in `supabase/migrations/`.

1. Create a new migration:
   ```bash
   supabase migration new <descriptive_name>
   ```
2. Apply migrations to a linked project:
   ```bash
   supabase db push
   ```
3. Verify RLS and Postgres security/performance advisors after every schema change:
   ```bash
   supabase db advisors
   ```

## 2. Automated Backups & Recovery Verification

1. **Managed Backups (Supabase):**
   - Enable daily automated backups (and Point-in-Time Recovery / PITR for production workloads) in the Supabase Dashboard under **Database → Backups**.
   - Never run destructive `DROP TABLE` or unverified `TRUNCATE` commands against production without taking a manual snapshot first.
2. **Quarterly Restore Drill:**
   - Restore the latest backup into a staging branch/project (`supabase branches create` or staging DB) and run `npm test` + `GET /api/health` against it to verify schema, RLS policies, and data integrity.

## 3. Observability & Incident Response

- **Request Tracing:** Every `/api/*` response includes an `X-Request-Id` header. Structured JSON logs (`backend/src/lib/logger.ts`) emit `requestId`, `method`, `path`, `status`, `durationMs`, `userId`, and sanitized `error` messages.
- **Health Checks:** `GET /api/health` reports service uptime and live Supabase database latency.
- **Admin System Console:** `/admin/system` surfaces recent 4xx/5xx request telemetry and table health probes.
- **Incident Rollback:**
  - **Frontend (Vercel):** Promote the previous known-good deployment in the Vercel Dashboard.
  - **Backend (Cloudflare Workers):** Roll back to the previous Worker version via `npx wrangler rollback` or the Cloudflare Dashboard.
  - **Database:** Apply a forward-fix migration or restore to a PITR timestamp if data corruption occurred.
