// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readFileSync } from "node:fs";
import { DEFAULT_PREFS, parsePrefs, parseTheme } from "./prefs";

describe("stored preferences", () => {
  it("corrupt shapes fall back to defaults instead of crashing", () => {
    for (const raw of [null, "", "{nope", "null", "[]", '"ur-PK"', "42", "true"]) {
      expect(parsePrefs(raw)).toEqual(DEFAULT_PREFS);
    }
  });
  it("valid fields survive, wrong-typed fields fall back alone", () => {
    expect(parsePrefs(JSON.stringify({
      locale: "ur-PK", density: "comfortable", motion: "reduced",
      privacy: true, folded: true,
    }))).toEqual({
      locale: "ur-PK", density: "comfortable", motion: "reduced",
      privacy: true, folded: true,
    });
    expect(parsePrefs(JSON.stringify({
      locale: 7, density: "wide", motion: "fast", privacy: "yes", folded: 1,
    }))).toEqual(DEFAULT_PREFS);
  });
  it("theme accepts only the three known values", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("system")).toBe("system");
    expect(parseTheme("blue")).toBe("system");
    expect(parseTheme(null)).toBe("system");
  });
  it("the shell reads preferences through the sanitiser only", () => {
    const app = readFileSync(new URL("../app/App.tsx", import.meta.url), "utf8");
    expect(app).toContain("parsePrefs(readStored(\"ledgink.prefs\"))");
    expect(app).not.toContain("JSON.parse(localStorage.getItem(\"ledgink.prefs\")");
    expect(app).not.toContain("localStorage.getItem(\"ledgink.theme\")");
    expect(app).not.toContain("localStorage.setItem(\"ledgink.theme\"");
  });
});
