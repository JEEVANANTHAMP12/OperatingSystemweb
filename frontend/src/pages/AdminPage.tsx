import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Layers,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createLesson,
  createModule,
  deleteLesson,
  deleteModule,
  getCurriculum,
  getLessonBySlug,
  updateLesson,
  updateModule,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { LessonSummary, ModuleWithLessons } from "@/lib/types";
import { cn } from "@/lib/utils";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminPage() {
  const { isAdmin, accessToken } = useAuth();
  const [tab, setTab] = useState<"modules" | "lessons">("modules");
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  // Module form state
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [modTitle, setModTitle] = useState("");
  const [modSlug, setModSlug] = useState("");
  const [modDesc, setModDesc] = useState("");
  const [modOrder, setModOrder] = useState(1);

  // Lesson form state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lesModuleId, setLesModuleId] = useState("");
  const [lesTitle, setLesTitle] = useState("");
  const [lesSlug, setLesSlug] = useState("");
  const [lesDesc, setLesDesc] = useState("");
  const [lesDuration, setLesDuration] = useState("15 min");
  const [lesLevel, setLesLevel] = useState("Beginner");
  const [lesOrder, setLesOrder] = useState(1);
  const [lesContent, setLesContent] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await getCurriculum();
    setModules(res.modules);
    setLessons(res.lessons);
    if (!lesModuleId && res.modules[0]) {
      setLesModuleId(res.modules[0].id);
    }
    setLoading(false);
  }, [lesModuleId]);

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadData]);

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
          <ShieldCheck className="size-6" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account does not have the <code className="rounded bg-muted px-1">admin</code>{" "}
          role.
        </p>
        <Link
          to="/dashboard"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-6")}
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  function resetModuleForm() {
    setEditingModuleId(null);
    setModTitle("");
    setModSlug("");
    setModDesc("");
    setModOrder(modules.length + 1);
  }

  function resetLessonForm() {
    setEditingLessonId(null);
    setLesModuleId(modules[0]?.id ?? "");
    setLesTitle("");
    setLesSlug("");
    setLesDesc("");
    setLesDuration("15 min");
    setLesLevel("Beginner");
    setLesOrder(lessons.length + 1);
    setLesContent("");
  }

  async function handleSaveModule(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        title: modTitle.trim(),
        slug: (modSlug.trim() || slugify(modTitle)),
        description: modDesc.trim(),
        order: Number(modOrder) || 1,
      };
      if (editingModuleId) {
        await updateModule(accessToken, editingModuleId, payload);
        setFeedback({ type: "ok", text: "Module updated." });
      } else {
        await createModule(accessToken, payload);
        setFeedback({ type: "ok", text: "Module created." });
      }
      resetModuleForm();
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save module.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteModule(id: string) {
    if (!accessToken || !window.confirm("Delete this module and its lessons?")) return;
    setFeedback(null);
    try {
      await deleteModule(accessToken, id);
      setFeedback({ type: "ok", text: "Module deleted." });
      if (editingModuleId === id) resetModuleForm();
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to delete module.",
      });
    }
  }

  async function handleEditLesson(summary: LessonSummary) {
    setTab("lessons");
    setEditingLessonId(summary.id);
    setLesModuleId(summary.module_id);
    setLesTitle(summary.title);
    setLesSlug(summary.slug);
    setLesDesc(summary.description);
    setLesDuration(summary.duration);
    setLesLevel(summary.level);
    setLesOrder(summary.order);
    const { lesson } = await getLessonBySlug(summary.slug);
    setLesContent(lesson?.content ?? "");
  }

  async function handleSaveLesson(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        moduleId: lesModuleId,
        title: lesTitle.trim(),
        slug: (lesSlug.trim() || slugify(lesTitle)),
        description: lesDesc.trim(),
        duration: lesDuration.trim(),
        level: lesLevel.trim(),
        order: Number(lesOrder) || 1,
        content: lesContent,
      };
      if (editingLessonId) {
        await updateLesson(accessToken, editingLessonId, payload);
        setFeedback({ type: "ok", text: "Lesson updated." });
      } else {
        await createLesson(accessToken, payload);
        setFeedback({ type: "ok", text: "Lesson created." });
      }
      resetLessonForm();
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save lesson.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLesson(id: string) {
    if (!accessToken || !window.confirm("Delete this lesson?")) return;
    setFeedback(null);
    try {
      await deleteLesson(accessToken, id);
      setFeedback({ type: "ok", text: "Lesson deleted." });
      if (editingLessonId === id) resetLessonForm();
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to delete lesson.",
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="animate-os-fade-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="outline" className="gap-1.5 text-[11px]">
            <ShieldCheck className="size-3 text-emerald-500" />
            Admin Console
          </Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Manage Curriculum
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, and organize Operating Systems modules and lessons.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={tab === "modules" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("modules")}
          >
            <Layers className="size-3.5" />
            Modules ({modules.length})
          </Button>
          <Button
            type="button"
            variant={tab === "lessons" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("lessons")}
          >
            <BookOpen className="size-3.5" />
            Lessons ({lessons.length})
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "mt-6 rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading curriculum...
        </div>
      ) : tab === "modules" ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card>
            <CardHeader>
              <CardTitle>All Modules</CardTitle>
              <CardDescription>Ordered curriculum sections.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {modules.map((mod) => (
                <div
                  key={mod.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-border/60 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{mod.order}
                      </span>
                      <p className="truncate text-sm font-semibold">{mod.title}</p>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {mod.description}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                      /{mod.slug} · {mod.lessons.length} lessons
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => {
                        setEditingModuleId(mod.id);
                        setModTitle(mod.title);
                        setModSlug(mod.slug);
                        setModDesc(mod.description);
                        setModOrder(mod.order);
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={() => handleDeleteModule(mod.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{editingModuleId ? "Edit Module" : "New Module"}</CardTitle>
              <CardDescription>
                {editingModuleId
                  ? "Update module details."
                  : "Add a new module to the curriculum."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveModule} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="mod-title">Title</Label>
                  <Input
                    id="mod-title"
                    value={modTitle}
                    onChange={(e) => {
                      setModTitle(e.target.value);
                      if (!editingModuleId) setModSlug(slugify(e.target.value));
                    }}
                    placeholder="Processes & Scheduling"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-slug">Slug</Label>
                  <Input
                    id="mod-slug"
                    value={modSlug}
                    onChange={(e) => setModSlug(e.target.value)}
                    placeholder="processes-and-scheduling"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-desc">Description</Label>
                  <Input
                    id="mod-desc"
                    value={modDesc}
                    onChange={(e) => setModDesc(e.target.value)}
                    placeholder="Short summary of this module"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-order">Order</Label>
                  <Input
                    id="mod-order"
                    type="number"
                    min={1}
                    value={modOrder}
                    onChange={(e) => setModOrder(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1">
                    {saving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    {editingModuleId ? "Save changes" : "Create module"}
                  </Button>
                  {editingModuleId ? (
                    <Button type="button" variant="outline" onClick={resetModuleForm}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card>
            <CardHeader>
              <CardTitle>All Lessons</CardTitle>
              <CardDescription>Click edit to modify lesson Markdown.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {lessons.map((les) => (
                <div
                  key={les.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-border/60 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{les.order}
                      </span>
                      <p className="truncate text-sm font-semibold">{les.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {les.duration} · {les.level}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => void handleEditLesson(les)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={() => handleDeleteLesson(les.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{editingLessonId ? "Edit Lesson" : "New Lesson"}</CardTitle>
              <CardDescription>Supports full GitHub-flavored Markdown.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveLesson} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="les-module">Module</Label>
                  <select
                    id="les-module"
                    value={lesModuleId}
                    onChange={(e) => setLesModuleId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                    required
                  >
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="les-title">Title</Label>
                  <Input
                    id="les-title"
                    value={lesTitle}
                    onChange={(e) => {
                      setLesTitle(e.target.value);
                      if (!editingLessonId) setLesSlug(slugify(e.target.value));
                    }}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="les-slug">Slug</Label>
                  <Input
                    id="les-slug"
                    value={lesSlug}
                    onChange={(e) => setLesSlug(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="les-desc">Description</Label>
                  <Input
                    id="les-desc"
                    value={lesDesc}
                    onChange={(e) => setLesDesc(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="les-dur">Duration</Label>
                    <Input
                      id="les-dur"
                      value={lesDuration}
                      onChange={(e) => setLesDuration(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="les-lvl">Level</Label>
                    <Input
                      id="les-lvl"
                      value={lesLevel}
                      onChange={(e) => setLesLevel(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="les-ord">Order</Label>
                    <Input
                      id="les-ord"
                      type="number"
                      min={1}
                      value={lesOrder}
                      onChange={(e) => setLesOrder(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="les-content">Content (Markdown)</Label>
                  <textarea
                    id="les-content"
                    rows={8}
                    value={lesContent}
                    onChange={(e) => setLesContent(e.target.value)}
                    className="w-full rounded-md border border-input bg-background p-3 font-mono text-xs shadow-xs"
                    placeholder="# Lesson heading..."
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1">
                    {saving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    {editingLessonId ? "Save lesson" : "Create lesson"}
                  </Button>
                  {editingLessonId ? (
                    <Button type="button" variant="outline" onClick={resetLessonForm}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
