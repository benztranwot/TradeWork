import type { TextStyle } from "react-native";

export const colors = {
  primary: "#1d6fd1",
  primaryDark: "#1a5cab",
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
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { md: 8, lg: 12, full: 999 };

export const minTouchSize = 44;

export const typography = {
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  heading: { color: colors.text, fontSize: 22, fontWeight: "700" },
  subheading: { color: colors.text, fontSize: 18, fontWeight: "600" },
  body: { color: colors.text, fontSize: 16, lineHeight: 24 },
  label: { color: colors.text, fontSize: 14, fontWeight: "600" },
  small: { color: colors.muted, fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;
