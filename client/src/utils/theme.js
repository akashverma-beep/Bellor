export const THEME_STORAGE_KEY = "bellor_theme";
const LEGACY_THEME_STORAGE_KEY = "dashboard-theme";

export function normalizeTheme(value) {
  return String(value || "").toLowerCase() === "dark" ? "dark" : "light";
}

export function getStoredTheme() {
  const primary = localStorage.getItem(THEME_STORAGE_KEY);
  if (primary) return normalizeTheme(primary);

  const legacy = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
  if (legacy) return normalizeTheme(legacy);

  return "light";
}

export function setStoredTheme(theme) {
  const normalized = normalizeTheme(theme);
  localStorage.setItem(THEME_STORAGE_KEY, normalized);
  localStorage.setItem(LEGACY_THEME_STORAGE_KEY, normalized);
  return normalized;
}

export function applyTheme(theme) {
  const normalized = normalizeTheme(theme);
  document.body.className = normalized;
  return normalized;
}
