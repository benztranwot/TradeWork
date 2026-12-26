import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";

const config = JSON.parse(
  readFileSync("dist/staticwebapp.config.json", "utf8"),
);
const policy = new Map(
  config.globalHeaders["Content-Security-Policy"]
    .split(";")
    .map((directive) => {
      const [name, ...sources] = directive.trim().split(/\s+/);
      return [name, sources];
    }),
);

const pages = globSync("dist/**/*.html");
const problems = new Set();

if (pages.length === 0) {
  problems.add("dist has no HTML pages");
}

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  for (const [, attributes, code] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi,
  )) {
    if (/\ssrc=/i.test(attributes)) {
      continue;
    }
    const hash = `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
    if (!policy.get("script-src")?.includes(hash)) {
      problems.add(`script-src does not allow an inline script: ${hash}`);
    }
  }
}

const apiOrigin = new URL(process.env.EXPO_PUBLIC_API_URL).origin;
if (!policy.get("connect-src")?.includes(apiOrigin)) {
  problems.add(`connect-src does not allow the API: ${apiOrigin}`);
}

if (problems.size > 0) {
  console.error([...problems].join("\n"));
  process.exit(1);
}

console.log(
  `The content security policy allows all ${pages.length} pages and the API`,
);
