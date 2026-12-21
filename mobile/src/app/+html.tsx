import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";
import type { PropsWithChildren } from "react";

import { colorSchemeKey } from "@/ui/colorSchemeStorage.web";
import { themes } from "@/ui/theme";

const light = themes.light.colors.background;
const dark = themes.dark.colors.background;

const pageColors = `
html { background-color: ${light}; color-scheme: light; }
@media (prefers-color-scheme: dark) {
  html { background-color: ${dark}; color-scheme: dark; }
}
`;

const savedScheme = `
try {
  var saved = localStorage.getItem(${JSON.stringify(colorSchemeKey)});
  var isDark = saved === "dark" || saved === "light" ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  document.documentElement.style.backgroundColor = isDark ? ${JSON.stringify(dark)} : ${JSON.stringify(light)};
} catch (error) {}
`;

export default function Root({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, headNodes, htmlAttributes } =
    useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta content="IE=edge" httpEquiv="X-UA-Compatible" />
        <meta
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
          name="viewport"
        />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: pageColors }} />
        <script dangerouslySetInnerHTML={{ __html: savedScheme }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
