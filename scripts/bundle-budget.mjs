// SPDX-License-Identifier: Apache-2.0
// Bundle budget: shell JS under 350KB gzip (build-plan kill criterion).
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET = 350 * 1024;
let total = 0;
for (const file of readdirSync("dist/assets")) {
  if (!file.endsWith(".js")) continue;
  const gz = gzipSync(readFileSync(`dist/assets/${file}`)).length;
  total += gz;
  console.log(`${file}: ${(gz / 1024).toFixed(1)}KB gz`);
}
console.log(`total JS ${(total / 1024).toFixed(1)}KB gz, budget 350KB`);
if (total > BUDGET) { console.error("BUNDLE BUDGET EXCEEDED"); process.exit(1); }
console.log("bundle budget ok");
