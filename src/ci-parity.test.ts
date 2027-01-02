// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import ciRaw from "../.github/workflows/ci.yml?raw";
import pkgRaw from "../package.json?raw";

const browserTests = import.meta.glob("../tests/*.mjs", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("CI parity and browser-test dates", () => {
  it("runs every verify:ci step in the CI verify job", () => {
    const pkg = JSON.parse(pkgRaw) as { scripts: Record<string, string> };
    const steps = (pkg.scripts["verify:ci"] ?? "").split(" && ").map((s) => s.trim());
    expect(steps.length).toBeGreaterThan(1);
    for (const step of steps) {
      expect(ciRaw, `CI is missing verify:ci step: ${step}`).toContain(`- run: ${step}`);
    }
  });

  it("keeps hardcoded calendar dates out of browser tests", () => {
    // Fixed dates age out of relative windows (bank matching, due
    // dates) and turn green tests red with no code change. Browser
    // tests derive dates from today instead. Unit tests may use
    // fixed dates only with explicit as-of parameters.
    const dateLiteral = /\b20\d{2}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/20\d{2}\b/;
    const names = Object.keys(browserTests);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(browserTests[name], `${name} hardcodes a calendar date`).not.toMatch(dateLiteral);
    }
  });
});
