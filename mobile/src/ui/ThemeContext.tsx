import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { Platform, StyleSheet, useColorScheme } from "react-native";

import { readColorScheme, writeColorScheme } from "./colorSchemeStorage";
import { themes, type ColorScheme, type Theme } from "./theme";

type ThemeContextValue = Theme & { toggleColorScheme: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme() === "dark" ? "dark" : "light";
  const [chosenScheme, setChosenScheme] = useState<ColorScheme | null>(
    readColorScheme,
  );
  const scheme = chosenScheme ?? systemScheme;
  const theme = themes[scheme];

  useEffect(() => {
    if (Platform.OS === "web") {
      document.documentElement.style.colorScheme = scheme;
      document.documentElement.style.backgroundColor = theme.colors.background;
    }
  }, [scheme, theme]);

  const toggleColorScheme = () => {
    const next = scheme === "dark" ? "light" : "dark";
    writeColorScheme(next);
    setChosenScheme(next);
  };

  return (
    <ThemeContext value={{ ...theme, toggleColorScheme }}>
      {children}
    </ThemeContext>
  );
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return theme;
}

type StyleSheetInput = Parameters<typeof StyleSheet.create>[0];

export function createThemedStyles<T extends StyleSheetInput>(
  create: (theme: Theme) => T & StyleSheetInput,
) {
  const sheets = {
    light: StyleSheet.create(create(themes.light)),
    dark: StyleSheet.create(create(themes.dark)),
  };

  return function useStyles() {
    return sheets[useTheme().scheme];
  };
}
