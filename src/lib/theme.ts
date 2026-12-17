const KEY = "titipin-theme";

export type Theme = "light" | "dark";

export function getStoredTheme(): Theme {
  return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  window.localStorage.setItem(KEY, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function applyStoredTheme() {
  document.documentElement.classList.toggle("dark", getStoredTheme() === "dark");
}
