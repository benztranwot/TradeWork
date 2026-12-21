import type { TextStyle } from "react-native";

export type ColorScheme = "light" | "dark";

const lightColors = {
  primary: "#1d6fd1",
  primaryDark: "#1a5cab",
  onPrimary: "#ffffff",
  text: "#111827",
  muted: "#4b5563",
  border: "#808997",
  divider: "#dfe3e8",
  error: "#b91c1c",
  background: "#f3f5f8",
  surface: "#ffffff",
  selected: "#e8f1fc",
  success: "#166534",
  successSurface: "#dcfce7",
  warning: "#854d0e",
  warningSurface: "#fef3c7",
  backdrop: "rgba(17, 24, 39, 0.4)",
};

export type Colors = typeof lightColors;

const darkColors: Colors = {
  primary: "#6ba6f5",
  primaryDark: "#8dbbf7",
  onPrimary: "#0d1520",
  text: "#e8ebef",
  muted: "#a9b1bc",
  border: "#76808d",
  divider: "#2d343e",
  error: "#f58b8b",
  background: "#0f1318",
  surface: "#181d24",
  selected: "#1b2d45",
  success: "#6fd69a",
  successSurface: "#143222",
  warning: "#f2c25c",
  warningSurface: "#3a2d0f",
  backdrop: "rgba(0, 0, 0, 0.6)",
};

function createTypography(colors: Colors) {
  return {
    title: { color: colors.text, fontSize: 28, fontWeight: "700" },
    heading: { color: colors.text, fontSize: 22, fontWeight: "700" },
    subheading: { color: colors.text, fontSize: 18, fontWeight: "600" },
    body: { color: colors.text, fontSize: 16, lineHeight: 24 },
    label: { color: colors.text, fontSize: 14, fontWeight: "600" },
    small: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  } satisfies Record<string, TextStyle>;
}

export type Theme = {
  scheme: ColorScheme;
  colors: Colors;
  typography: ReturnType<typeof createTypography>;
};

export const themes: Record<ColorScheme, Theme> = {
  light: {
    scheme: "light",
    colors: lightColors,
    typography: createTypography(lightColors),
  },
  dark: {
    scheme: "dark",
    colors: darkColors,
    typography: createTypography(darkColors),
  },
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { md: 8, lg: 12, full: 999 };

export const minTouchSize = 44;

export const pageWidth = 960;

export const readingWidth = 680;
