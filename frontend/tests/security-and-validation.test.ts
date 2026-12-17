import { describe, expect, it } from "vitest";
import curriculumManifest from "../content/curriculum.json";
import { safeRedirectPath } from "../lib/redirect";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../lib/validation";
import {
  calculateLevel,
  calculateTotalXp,
  levelProgressPct,
  xpForNextLevel,
} from "../lib/xp";

describe("Frontend security & validation", () => {
  it("sanitizes post-auth redirect paths against open redirects", () => {
    expect(safeRedirectPath("/learn/paging?tab=notes")).toBe(
      "/learn/paging?tab=notes",
    );
    expect(safeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/learn/../admin")).toBe("/dashboard");
    expect(safeRedirectPath("/learn\n")).toBe("/dashboard");
    expect(safeRedirectPath(null, "/login")).toBe("/login");
  });

  it("excludes challenge solutions and testCases from frontend curriculum.json", () => {
    expect("challenges" in curriculumManifest).toBe(false);
    expect(JSON.stringify(curriculumManifest)).not.toContain("testCases");
    expect(curriculumManifest.modules).toHaveLength(10);
  });

  it("enforces password and registration rules", () => {
    expect(
      registerSchema.safeParse({
        name: "Ada",
        email: "Ada@Example.com",
        password: "Password1",
      }).success,
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        name: "Ada",
        email: "ada@example.com",
        password: "weak",
      }).success,
    ).toBe(false);

    expect(
      loginSchema.safeParse({ email: "invalid", password: "x" }).success,
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        password: "Password1",
        confirmPassword: "Password2",
      }).success,
    ).toBe(false);
  });

  it("computes XP and level progression consistently", () => {
    expect(calculateTotalXp(3, 25)).toBe(55);
    expect(calculateLevel(55)).toBe(1);
    expect(calculateLevel(100)).toBe(2);
    expect(xpForNextLevel(55)).toBe(45);
    expect(levelProgressPct(55)).toBeCloseTo(55);
  });
});
