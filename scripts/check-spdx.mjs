// SPDX-License-Identifier: Apache-2.0
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const files = execSync("git ls-files", { encoding: "utf8" }).trim().split("\n")
  .filter((f) => (/\.(ts|tsx|mjs|js|css|yml|yaml|html)$/.test(f) || f === ".githooks/commit-msg")
    // Vendored third-party OCR assets keep their upstream licences;
    // see THIRD_PARTY_NOTICES.md.
    && !f.startsWith("public/ocr/"));
const missing = files.filter((f) => !readFileSync(f, "utf8").includes("SPDX-License-Identifier: Apache-2.0"));
if (missing.length) { console.error("Missing SPDX header:\n" + missing.join("\n")); process.exit(1); }
console.log(`SPDX headers present on ${files.length} files`);
