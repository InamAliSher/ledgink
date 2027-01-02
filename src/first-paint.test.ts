// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import indexHtml from "../index.html?raw";
import themeInit from "../public/theme-init.js?raw";
import { LOCALES } from "./i18n/locales";

describe("first paint", () => {
  it("theme-init locale table matches the locale registry", () => {
    const table = themeInit.match(/var dirs = \{([\s\S]*?)\};/)?.[1] ?? "";
    const entries = [...table.matchAll(/"([\w-]+)":\s*"(ltr|rtl)"/g)]
      .map((m) => [m[1], m[2]]);
    expect(entries).toEqual(LOCALES.map((l) => [l.code, l.dir]));
    // Saved locale is validated against the table before use, so an
    // unknown value can never set lang/dir.
    expect(themeInit).toContain("hasOwnProperty.call(dirs, wanted)");
    expect(themeInit).toContain("ledgink.prefs");
  });

  it("index.html carries a noscript message and loading placeholder", () => {
    expect(indexHtml).toContain("<noscript>");
    expect(indexHtml).toContain("needs JavaScript");
    expect(indexHtml).toContain("books stay on this device");
    expect(indexHtml).toMatch(/<div id="root"><p[^>]*>Loading Ledgink…<\/p><\/div>/);
  });
});
