// SPDX-License-Identifier: Apache-2.0
// Zero-dependency Conventional Commits check for the commit-msg hook.
// Local only: no CI job. Enable with: git config core.hooksPath .githooks
import { readFileSync } from "node:fs";
const subject = readFileSync(process.argv[2], "utf8").split("\n")[0].trim();
if (/^(Merge|Revert|fixup!|squash!)/.test(subject)) process.exit(0);
const ok = /^(feat|fix|docs|refactor|test|perf|ci|chore|build)(\([a-z0-9-]+\))?!?: [a-z].{2,}$/.test(subject)
  && subject.length <= 72 && !subject.endsWith(".");
if (!ok) {
  console.error(`Commit subject must be type(scope): imperative summary, <=72 chars, no period.\nGot: ${subject}`);
  process.exit(1);
}
