import { Database } from "lucide-react";

export function SetupNotice({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background">
          <Database className="size-4 text-amber-600 dark:text-amber-400" />
        </span>
        <div className="text-sm">
          <p className="font-medium">Connect your backend</p>
          <p className="mt-1 leading-relaxed text-muted-foreground">
            {message}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Run <code className="rounded bg-muted px-1 py-0.5">supabase/schema.sql</code>{" "}
            in the Supabase SQL editor, add your Supabase keys and{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              NEXT_PUBLIC_API_URL
            </code>{" "}
            to{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              frontend/.env.local
            </code>
            , start the API, then run{" "}
            <code className="rounded bg-muted px-1 py-0.5">npm run db:seed</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
