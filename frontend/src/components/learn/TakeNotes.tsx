import { useEffect, useState } from "react";
import { Check, FileText, Save } from "lucide-react";

import { Button } from "@/components/ui/button";

type TakeNotesProps = {
  storageKey: string;
};

export function TakeNotes({ storageKey }: TakeNotesProps) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  useEffect(() => {
    try {
      setNote(window.localStorage.getItem(storageKey) ?? "");
      setStatus("idle");
    } catch {
      setNote("");
    }
  }, [storageKey]);

  useEffect(() => {
    if (status !== "saved") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  function handleSave() {
    try {
      window.localStorage.setItem(storageKey, note);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.35)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground">
            <FileText className="size-4" />
          </span>
          <h3 className="text-lg font-semibold tracking-tight">Take Notes</h3>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSave}
          className="h-8 gap-1.5 rounded-lg px-3"
        >
          {status === "saved" ? (
            <Check className="size-3.5 text-emerald-500" />
          ) : (
            <Save className="size-3.5" />
          )}
          {status === "saved" ? "Saved" : "Save Note"}
        </Button>
      </div>

      <textarea
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          if (status !== "idle") setStatus("idle");
        }}
        placeholder="Write your notes here..."
        aria-label="Lesson notes"
        className="mt-4 min-h-32 w-full resize-y rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-sm leading-relaxed text-foreground shadow-inner outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/20 focus:bg-background focus:ring-3 focus:ring-ring/20"
      />

      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Notes are stored in this browser.</span>
        <span className="tabular-nums">{note.length} chars</span>
      </div>
      {status === "error" ? (
        <p className="mt-1 text-[11px] text-destructive">
          Could not save your note. Check that browser storage is enabled.
        </p>
      ) : null}
    </section>
  );
}
