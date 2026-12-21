import type { ColorScheme } from "./theme";

export const colorSchemeKey = "tradework.colorScheme";

export function readColorScheme(): ColorScheme | null {
  try {
    const stored = window.localStorage.getItem(colorSchemeKey);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

export function writeColorScheme(scheme: ColorScheme) {
  try {
    window.localStorage.setItem(colorSchemeKey, scheme);
  } catch {
    return;
  }
}
