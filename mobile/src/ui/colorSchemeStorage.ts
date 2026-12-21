import * as SecureStore from "expo-secure-store";

import type { ColorScheme } from "./theme";

const key = "tradework.colorScheme";

export function readColorScheme(): ColorScheme | null {
  try {
    const stored = SecureStore.getItem(key);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

export function writeColorScheme(scheme: ColorScheme) {
  void SecureStore.setItemAsync(key, scheme).catch(() => undefined);
}
