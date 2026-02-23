const THEME_KEY = "dashboard-theme";
const LEGACY_THEME_KEY = "bellor_theme";

function normalizeTheme(value) {
  return value === "dark" ? "dark" : "light";
}

export function getStoredTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark") return v;

    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === "light" || legacy === "dark") return legacy;
  } catch {
    // ignore (SSR / privacy mode / blocked storage)
  }
  return "light";
}

export function applyTheme(theme) {
  const t = normalizeTheme(theme);
  if (typeof document !== "undefined" && document.body && document.documentElement) {
    document.body.classList.remove("light", "dark");
    document.body.classList.add(t);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(t);
  }
  return t;
}

export function setStoredTheme(theme) {
  const t = normalizeTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, t);
    localStorage.setItem(LEGACY_THEME_KEY, t);
  } catch {
    // ignore
  }
  applyTheme(t);
  return t;
}

