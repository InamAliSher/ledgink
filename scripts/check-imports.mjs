// SPDX-License-Identifier: Apache-2.0
// CI gate: Motion only via `m` + LazyMotion strict; never Number() on money.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

let failures = 0;
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
for (const file of walk("src").filter((f) => /\.tsx?$/.test(f))) {
  const text = readFileSync(file, "utf8");
  if (/\bimport\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*["']motion/.test(text)) {
    console.error(`${file}: full \`motion\` import banned — use \`m\` + LazyMotion strict`);
    failures++;
  }
  if (/Number\([^)]*(amountMinor|_minor)/.test(text)) {
    console.error(`${file}: Number() on money banned — bigint end to end`);
    failures++;
  }
  if (file.includes("src/core/") && /from\s*["']react/.test(text)) {
    console.error(`${file}: core must stay pure TypeScript, zero React imports`);
    failures++;
  }
}
if (failures) process.exit(1);
console.log("check-imports: clean");
