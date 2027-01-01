// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
const readme = readFileSync("README.md", "utf8");
const roadmap = readFileSync("docs/ROADMAP.md", "utf8");
// Counts are derived from source so docs cannot drift silently:
// screens from the screens test, dictionary size from a dictionary.
const screensSource = readFileSync("tests/screens.mjs", "utf8");
const screens = screensSource.match(/const screens=\[([^\]]+)\]/)[1]
  .split(",").filter((name) => name.trim()).length;
const dictionary = (await import("../src/i18n/dict/ar-AE.ts")).default;
const strings = Object.keys(dictionary).length.toLocaleString("en-AU");
const stale = ["browser-to-server relay flow is not finished", "164 unit tests", "180 unit tests", "190+ unit tests"];
const required = ["relay push and pull", "period close checklist",
  "reconciliation report", "salvage value",
  `${screens} screens`, `${strings} strings`];
const problems = [
  ...stale.filter((text) => readme.includes(text)).map((text) => `stale: ${text}`),
  ...required.filter((text) => !readme.includes(text)).map((text) => `missing: ${text}`),
  ...(roadmap.includes(`${strings} strings`) ? [] : [`roadmap dictionary count drift: expected ${strings} strings`]),
  ...[...readme.matchAll(/(\d+) screens/g)]
    .filter((match) => Number(match[1]) !== screens)
    .map((match) => `screens count drift: README says ${match[1]}, screens test has ${screens}`),
  ...(() => {
    const readmeTests = readme.match(/(\d+) unit tests/)?.[1];
    const roadmapTests = roadmap.match(/(\d+) unit tests/)?.[1];
    return readmeTests && readmeTests === roadmapTests ? []
      : [`unit test count drift: README ${readmeTests}, ROADMAP ${roadmapTests}`];
  })(),
  ...[...readme.matchAll(/([\d,]+) strings/g)]
    .filter((match) => match[1] !== strings)
    .map((match) => `dictionary count drift: README says ${match[1]}, dictionary has ${strings}`),
];
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`README current (${screens} screens, ${strings} strings)`);
