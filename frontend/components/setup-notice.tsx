import { AlertCircle } from "lucide-react";

export function SetupNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 text-sm"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
        <AlertCircle className="size-4" />
      </span>
      <div>
        <p className="font-medium text-foreground">Service temporarily unavailable</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
