// SPDX-License-Identifier: Apache-2.0
import { readFileSync, writeFileSync } from "node:fs";

const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const packages = new Map();
for (const [path, meta] of Object.entries(lock.packages ?? {})) {
  if (!path.startsWith("node_modules/")) continue;
  const name = path.split("node_modules/").at(-1);
  packages.set(name, { version: meta.version ?? "?", license: meta.license ?? "UNKNOWN" });
}
const counts = new Map();
for (const { license } of packages.values()) counts.set(license, (counts.get(license) ?? 0) + 1);
const summary = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([license, count]) => `${license} ${count}`).join(", ");
const lines = [...packages.entries()].sort(([a], [b]) => a.localeCompare(b))
  .map(([name, meta]) => `- ${name} ${meta.version} — ${meta.license}`);
const expected = `# Third-party notices\n\nLedgink bundles and builds with the packages below, generated from [package-lock.json](package-lock.json). Each keeps its own licence; full licence texts ship in each package. Fonts are OFL-1.1. Summary: ${summary}.\n\n${lines.join("\n")}\n`;
if (process.argv.includes("--write")) {
  writeFileSync("THIRD_PARTY_NOTICES.md", expected);
  console.log(`wrote ${packages.size} notices`);
} else if (readFileSync("THIRD_PARTY_NOTICES.md", "utf8") !== expected) {
  console.error("THIRD_PARTY_NOTICES.md is stale. Run: node scripts/check-notices.mjs --write");
  process.exit(1);
} else {
  console.log(`${packages.size} third-party notices current`);
}
