# OS.learn — Admin Console Design & Architecture

> [!NOTE]
> Design and architecture specification for the **OS.learn Admin Console** (`/admin/*`), restricted to users with `app_metadata.role === "admin"`.

---

## 1. Access Control & Routing

```mermaid
flowchart LR
  User["Signed-in User"] --> Check{"isAdmin === true?"}
  Check -- "No" --> Learner["Learner Routes (/dashboard, /learn, /curriculum)"]
  Check -- "Yes" --> AdminLayout["AdminOnlyLayout (/admin/*)"]
  AdminLayout --> Dash["/admin (AdminDashboardPage)"]
  AdminLayout --> Users["/admin/users (AdminUsersPage)"]
  AdminLayout --> Analytics["/admin/analytics (AdminAnalyticsPage)"]
  AdminLayout --> System["/admin/system (AdminSystemPage)"]
  AdminLayout --> Profile["/admin/profile (ProfilePage)"]
```

- **Frontend Guard**: `AdminOnlyLayout` in `frontend/src/App.tsx` + `isAdmin` in `frontend/lib/auth-context.tsx` (`user?.app_metadata?.role === "admin"`).
- **Backend Guard**: `adminMiddleware` in `backend/src/middleware/admin.ts` enforces `admin` role on all curriculum/admin mutation endpoints (`403 Forbidden` otherwise).

---

## 2. Admin Pages & Responsibilities

| Route | Component | Purpose |
| --- | --- | --- |
| `/admin` | `AdminDashboardPage` (`frontend/src/pages/admin/AdminDashboardPage.tsx`) | Operations overview, curriculum & platform KPIs, quick actions |
| `/admin/users` | `AdminUsersPage` (`frontend/src/pages/admin/AdminUsersPage.tsx`) | User directory, role inspection, and learner activity |
| `/admin/analytics` | `AdminAnalyticsPage` (`frontend/src/pages/admin/AdminAnalyticsPage.tsx`) | Lesson completion rates, module engagement, and XP trends |
| `/admin/system` | `AdminSystemPage` (`frontend/src/pages/admin/AdminSystemPage.tsx`) | Backend health, Supabase status, and system diagnostics |
| `/admin/profile` | `ProfilePage` (`frontend/src/pages/ProfilePage.tsx`) | Admin account profile |

---

## 3. UI & Navigation

- **Header**: `AppHeader` (`frontend/components/app-header.tsx`) switches to admin navigation (`Admin console`, `Profile`) when `isAdmin` is true, with sticky `backdrop-blur-xl` styling, theme toggle, user avatar pill, and `Sign out`.
- **No Footer**: Admin routes render without a footer for a focused operations workspace.
- **Visual Consistency**: Uses the same OKLCH light/dark tokens, `Card` / `Badge` / `Button` primitives from `shadcn/ui`, and `animate-os-fade-up` entrance transitions.

---

## 4. Admin API Endpoints

| Method & Path | Middleware | Purpose |
| --- | --- | --- |
| `GET /api/admin/overview` | `authMiddleware`, `adminMiddleware` | API, database, presence, and curriculum overview |
| `GET /api/admin/users` | `authMiddleware`, `adminMiddleware` | Paginated user list with progress counts |
| `PATCH /api/admin/users/:id/role` | `authMiddleware`, `adminMiddleware`, `validate(setUserRoleSchema)` | Grant or revoke administrator access |
| `GET /api/admin/analytics` | `authMiddleware`, `adminMiddleware` | Signups, module completion rates, and activity |
| `GET /api/admin/system` | `authMiddleware`, `adminMiddleware` | Health checks, build metadata, and request logs |
