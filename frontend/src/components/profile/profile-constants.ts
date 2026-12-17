import { BarChart3, LayoutDashboard, ServerCog, Users } from "lucide-react";

export const ADMIN_LINKS = [
  {
    to: "/admin",
    label: "Dashboard",
    description: "API, database, and live sessions",
    icon: LayoutDashboard,
  },
  {
    to: "/admin/users",
    label: "User management",
    description: "Accounts, roles, and activity",
    icon: Users,
  },
  {
    to: "/admin/analytics",
    label: "Analytics",
    description: "Signups, usage, and progress",
    icon: BarChart3,
  },
  {
    to: "/admin/system",
    label: "System",
    description: "Health checks, logs, and builds",
    icon: ServerCog,
  },
];

export const ADMIN_PERMISSIONS = [
  "Grant or revoke administrator access",
  "Review learner progress and signup analytics",
  "Monitor API health, database tables, and request logs",
];

export function localDateKey(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
