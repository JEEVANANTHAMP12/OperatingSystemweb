import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  ThemeContext,
  type ResolvedTheme,
  type Theme,
} from "@/components/theme-context";

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredTheme(storageKey: string, defaultTheme: Theme): Theme {
  if (typeof window === "undefined") return defaultTheme;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return defaultTheme;
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  enableSystem = true,
  disableTransitionOnChange = false,
  storageKey = "theme",
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
  storageKey?: string;
}) {
  const [theme, setThemeState] = useState<Theme>(() =>
    getStoredTheme(storageKey, defaultTheme),
  );
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  useEffect(() => {
    if (!enableSystem) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [enableSystem]);

  const resolvedTheme: ResolvedTheme =
    theme === "system"
      ? enableSystem
        ? systemTheme
        : defaultTheme === "system"
          ? "light"
          : defaultTheme
      : theme;

  useEffect(() => {
    const root = document.documentElement;
    const isDark = resolvedTheme === "dark";
    const changed = root.classList.contains("dark") !== isDark;
    let frame = 0;

    if (changed && disableTransitionOnChange) {
      root.classList.add("disable-theme-transitions");
      frame = window.requestAnimationFrame(() => {
        root.classList.remove("disable-theme-transitions");
      });
    }

    root.classList.toggle("dark", isDark);
    root.style.colorScheme = resolvedTheme;

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      root.classList.remove("disable-theme-transitions");
    };
  }, [resolvedTheme, disableTransitionOnChange]);

  const setTheme = useCallback(
    (nextTheme: Theme) => {
      setThemeState(nextTheme);
      try {
        window.localStorage.setItem(storageKey, nextTheme);
      } catch {
        // Ignore storage errors.
      }
    },
    [storageKey],
  );

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
