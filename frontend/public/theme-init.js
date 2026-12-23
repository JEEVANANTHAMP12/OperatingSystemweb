(function () {
  try {
    const theme = localStorage.getItem("theme");
    const dark =
      theme === "dark" ||
      (theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch {
    // Theme initialization is best-effort; the app must still start if unavailable.
  }
})();
