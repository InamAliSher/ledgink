// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
const text = readFileSync("docs/RESOURCE-USE.md", "utf8");
for (const needle of ["27 December master programme", "clean-code", "testing-pro",
  "impeccable", "security-audit", "humanizer", "accounting workflow",
  "exact-money", "accessibility practice", "31 December final sweep",
  "ledgink-autoloop", "harness2 pattern", "knip", "tesseract.js"]) {
  if (!text.includes(needle)) { console.error(`RESOURCE-USE missing ${needle}`); process.exit(1); }
}
console.log("Resource use current");
