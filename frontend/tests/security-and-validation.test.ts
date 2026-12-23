import { describe, expect, it, vi } from "vitest";
import curriculumManifest from "../content/curriculum.json";
import { getApiBaseUrl } from "../lib/api";
import { hasCookieConsent } from "../lib/cookie-consent";
import { getLocalCurriculumSummary } from "../lib/local-curriculum";
import { checkPwnedPassword } from "../lib/pwned-password";
import { safeRedirectPath } from "../lib/redirect";
import { isHttpsUrl } from "../lib/url";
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
  it("keeps optional cookie categories disabled until consent is saved", () => {
    expect(hasCookieConsent("essential")).toBe(true);
    expect(hasCookieConsent("preferences")).toBe(false);
    expect(hasCookieConsent("analytics")).toBe(false);
  });

  it("derives displayed course totals from the complete local curriculum", () => {
    const summary = getLocalCurriculumSummary();

    expect(summary.moduleCount).toBe(13);
    expect(summary.lessonCount).toBe(53);
    expect(
      summary.modules.reduce((total, module) => total + module.lessonCount, 0),
    ).toBe(summary.lessonCount);
  });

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
    expect(curriculumManifest.modules).toHaveLength(13);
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

  it("rejects invalid or non-http API base URLs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    vi.stubEnv("VITE_API_URL", "not a url");
    expect(getApiBaseUrl()).toBeNull();

    vi.stubEnv("VITE_API_URL", "ftp://api.example.com");
    expect(getApiBaseUrl()).toBeNull();

    vi.stubEnv("VITE_API_URL", "http://localhost:3001/");
    expect(getApiBaseUrl()).toBe("http://localhost:3001");

    vi.stubEnv("VITE_API_URL", "https://api.example.com/");
    expect(getApiBaseUrl()).toBe("https://api.example.com");

    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("refuses plain-HTTP APIs from production builds (loopback exempt)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("PROD", true);

    vi.stubEnv("VITE_API_URL", "http://api.example.com");
    expect(getApiBaseUrl()).toBeNull();

    vi.stubEnv("VITE_API_URL", "http://192.168.1.20:3001");
    expect(getApiBaseUrl()).toBeNull();

    vi.stubEnv("VITE_API_URL", "https://api.example.com");
    expect(getApiBaseUrl()).toBe("https://api.example.com");

    vi.stubEnv("VITE_API_URL", "http://localhost:3001");
    expect(getApiBaseUrl()).toBe("http://localhost:3001");

    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("only accepts https URLs for third-party links, with optional host allowlist", () => {
    expect(isHttpsUrl("https://github.com/someone")).toBe(true);
    expect(isHttpsUrl("https://github.com/someone", ["github.com"])).toBe(true);

    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("data:text/html,<script>x</script>")).toBe(false);
    expect(isHttpsUrl("http://github.com/someone")).toBe(false);
    expect(isHttpsUrl("https://evil.com/x", ["github.com"])).toBe(false);
    expect(isHttpsUrl("https://github.com.evil.com/x", ["github.com"])).toBe(
      false,
    );
    expect(isHttpsUrl("https://user:pass@github.com/x")).toBe(false);
    expect(isHttpsUrl("not a url")).toBe(false);
    expect(isHttpsUrl(null)).toBe(false);
    expect(isHttpsUrl(`https://github.com/${"a".repeat(3000)}`)).toBe(false);
  });

  it("computes XP and level progression consistently", () => {
    expect(calculateTotalXp(3, 25)).toBe(55);
    expect(calculateLevel(55)).toBe(1);
    expect(calculateLevel(100)).toBe(2);
    expect(xpForNextLevel(55)).toBe(45);
    expect(levelProgressPct(55)).toBeCloseTo(55);
  });

  it("checks breached passwords via k-anonymity 5-char prefix and fails open on errors", async () => {
    vi.stubEnv("VITE_API_URL", "https://api.example.com");
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    // SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
    fetchMock.mockResolvedValueOnce(
      new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:12345\r\n", {
        status: 200,
      }),
    );
    const hit = await checkPwnedPassword("password");
    expect(hit).toEqual({ breached: true, count: 12345 });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/security/pwned-range/5BAA6",
      expect.objectContaining({ method: "GET", credentials: "omit" }),
    );

    // Zero-count padding entry must NOT be flagged as breached.
    fetchMock.mockResolvedValueOnce(
      new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:0\r\n", {
        status: 200,
      }),
    );
    expect(await checkPwnedPassword("password")).toEqual({
      breached: false,
      count: 0,
    });

    // Upstream failure fails open.
    fetchMock.mockResolvedValueOnce(new Response("error", { status: 503 }));
    expect(await checkPwnedPassword("password")).toEqual({
      breached: false,
      count: 0,
    });

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
});
