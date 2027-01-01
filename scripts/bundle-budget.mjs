// SPDX-License-Identifier: Apache-2.0
// Bundle budget: initial shell JS under 350KB gzip (build-plan kill
// criterion). The shell is the entry chunk plus everything it imports
// statically; lazy chunks (screens, language dictionaries) load on
// demand and are reported separately, never hidden.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET = 350 * 1024;
const files = readdirSync("dist/assets").filter((f) => f.endsWith(".js"));
const gz = new Map(files.map((f) => [f, gzipSync(readFileSync(`dist/assets/${f}`)).length]));

const html = readFileSync("dist/index.html", "utf8");
const entry = html.match(/assets\/([\w.-]+\.js)/)?.[1];
if (!entry || !gz.has(entry)) { console.error("entry chunk not found"); process.exit(1); }

// Static import closure from the entry: `from"./x.js"` and bare
// `import"./x.js"`, but not dynamic `import("./x.js")`.
const shell = new Set([entry]);
const queue = [entry];
while (queue.length) {
  const file = queue.pop();
  const source = readFileSync(`dist/assets/${file}`, "utf8");
  for (const match of source.matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) {
    if (!shell.has(match[1])) { shell.add(match[1]); queue.push(match[1]); }
  }
}

let shellTotal = 0;
let lazyTotal = 0;
for (const file of files) {
  const size = gz.get(file);
  if (shell.has(file)) shellTotal += size; else lazyTotal += size;
  console.log(`${file}: ${(size / 1024).toFixed(1)}KB gz${shell.has(file) ? " (shell)" : " (lazy)"}`);
}
console.log(`shell JS ${(shellTotal / 1024).toFixed(1)}KB gz, budget 350KB; lazy JS ${(lazyTotal / 1024).toFixed(1)}KB gz; total JS ${((shellTotal + lazyTotal) / 1024).toFixed(1)}KB gz`);
if (shellTotal > BUDGET) { console.error("BUNDLE BUDGET EXCEEDED"); process.exit(1); }
console.log("bundle budget ok");
