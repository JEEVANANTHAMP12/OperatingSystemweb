import { describe, expect, it } from "vitest";
import {
  buildActivityHeatmap,
  computeStreakStats,
  findNextLesson,
  sortCompletedLessons,
} from "../src/components/profile/profile-metrics";
import type { ModuleWithLessons, ProgressRecord } from "../lib/types";

const SAMPLE_MODULES: ModuleWithLessons[] = [
  {
    id: "m1",
    slug: "intro",
    title: "Introduction",
    description: "Basics",
    order_index: 1,
    lessons: [
      {
        id: "l1",
        module_id: "m1",
        slug: "what-is-os",
        title: "What is an OS?",
        duration: "10 min",
        difficulty: "beginner",
        order_index: 1,
      },
      {
        id: "l2",
        module_id: "m1",
        slug: "system-calls",
        title: "System Calls",
        duration: "12 min",
        difficulty: "beginner",
        order_index: 2,
      },
    ],
  },
];

describe("profile-metrics helpers", () => {
  it("computes current, best, and active day streaks", () => {
    const now = new Date("2026-12-21T12:00:00");
    const stats = computeStreakStats(
      [
        "2026-12-10T09:00:00",
        "2026-12-11T09:00:00",
        "2026-12-12T09:00:00",
        "2026-12-13T09:00:00",
        "2026-12-20T10:00:00",
        "2026-12-21T08:00:00",
        "2026-12-21T09:30:00",
      ],
      now,
    );
    expect(stats).toEqual({ current: 2, best: 4, activeDays: 6 });
  });

  it("keeps current streak alive when yesterday was active", () => {
    const now = new Date("2026-12-21T12:00:00");
    const stats = computeStreakStats(["2026-12-20T10:00:00"], now);
    expect(stats).toEqual({ current: 1, best: 1, activeDays: 1 });
  });

  it("builds a 28-day activity heatmap with intensity levels", () => {
    const now = new Date("2026-12-21T12:00:00");
    const grid = buildActivityHeatmap(
      [
        "2026-12-21T08:00:00",
        "2026-12-21T09:00:00",
        "2026-12-21T10:00:00",
        "2026-12-21T11:00:00",
        "2026-12-19T10:00:00",
      ],
      28,
      now,
    );
    expect(grid).toHaveLength(28);
    expect(grid[grid.length - 1].isToday).toBe(true);
    expect(grid[grid.length - 1].count).toBe(4);
    expect(grid[grid.length - 1].level).toBe(3);
    expect(grid[grid.length - 3].level).toBe(1);
  });

  it("finds the next unfinished lesson and sorts completed lessons newest-first", () => {
    const progress: ProgressRecord[] = [
      {
        id: "p1",
        user_id: "u1",
        lesson_id: "l1",
        completed: true,
        completed_at: "2026-12-20T10:00:00Z",
      },
      {
        id: "p2",
        user_id: "u1",
        lesson_id: "l2",
        completed: true,
        completed_at: "2026-12-21T10:00:00Z",
      },
    ];
    expect(findNextLesson(SAMPLE_MODULES, new Set(["l1"]))?.lesson.slug).toBe(
      "system-calls",
    );
    expect(findNextLesson(SAMPLE_MODULES, new Set(["l1", "l2"]))).toBeNull();

    const sorted = sortCompletedLessons(SAMPLE_MODULES, progress);
    expect(sorted.map((item) => item.id)).toEqual(["l2", "l1"]);
  });
});
