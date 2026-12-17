import { AlertCircle, Check, CheckCircle2, Circle } from "lucide-react";

import { cn } from "@/lib/utils";
import { getPasswordRules } from "@/lib/validation";

export function AuthErrorMessage({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="animate-os-slide-down flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function AuthStatusMessage({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="animate-os-slide-down flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function PasswordRequirementsList({
  id,
  password,
}: {
  id: string;
  password: string;
}) {
  const rules = getPasswordRules(password);

  return (
    <ul
      id={id}
      aria-label="Password requirements"
      className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1"
    >
      {rules.map((rule) => (
        <li
          key={rule.label}
          aria-label={`${rule.label}: ${rule.satisfied ? "met" : "not met"}`}
          className={cn(
            "flex items-center gap-2 text-xs transition-colors duration-200 motion-reduce:transition-none",
            rule.satisfied
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-200 motion-reduce:transition-none",
              rule.satisfied ? "bg-emerald-500/15" : "bg-muted",
            )}
            aria-hidden="true"
          >
            {rule.satisfied ? (
              <Check className="size-3 animate-os-pop-in" />
            ) : (
              <Circle className="size-2.5" />
            )}
          </span>
          {rule.label}
        </li>
      ))}
    </ul>
  );
}
