// SPDX-License-Identifier: Apache-2.0
// Every relative markdown link target must exist; file references in code
// ticks that look like repo paths must be links instead.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const skip = new Set(["node_modules", ".git", "dist"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith(".md")) files.push(path);
  }
})(root);

let problems = 0, links = 0;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const rel = file.slice(root.length + 1);
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    links++;
    const path = resolve(dirname(file), decodeURIComponent(target.split("#")[0]));
    if (!existsSync(path)) { console.log(`BROKEN ${rel}: ${target}`); problems++; }
  }
  for (const m of text.matchAll(/`((?:docs|src|\.github)\/[\w./-]+|[A-Z_]+\.md|LICENSE|NOTICE)`/g)) {
    console.log(`NOT CLICKABLE ${rel}: \`${m[1]}\` should be a markdown link`);
    problems++;
  }
}
console.log(`${files.length} markdown files, ${links} relative links checked, ${problems} problems`);
process.exit(problems ? 1 : 0);
