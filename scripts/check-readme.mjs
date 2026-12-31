// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
const readme = readFileSync("README.md", "utf8");
const stale = ["browser-to-server relay flow is not finished", "164 unit tests", "180 unit tests", "190+ unit tests"];
const required = ["197 unit tests", "relay push and pull", "period close checklist",
  "reconciliation summary", "salvage value"];
const problems = [
  ...stale.filter((text) => readme.includes(text)).map((text) => `stale: ${text}`),
  ...required.filter((text) => !readme.includes(text)).map((text) => `missing: ${text}`),
];
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log("README current");
