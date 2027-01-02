// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { pluralCategory, pluralMessages, pluralText } from "./plurals";
import { intlLocale, joinMessages, localiseMessage } from "./catalog";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";

const LOCALES = ["en-AU", "ur-PK", "ar-AE", "hi-IN", "id-ID", "ms-MY", "es-ES", "fr-FR", "de-DE", "pt-BR"];
describe("plural messages", () => {
  it("every message covers every plural category of every locale", () => {
    for (const [id, byLocale] of Object.entries(pluralMessages)) {
      for (const locale of LOCALES) {
        const forms = (byLocale as Record<string, Record<string, string>>)[locale];
        expect(forms, `${id} ${locale}`).toBeTruthy();
        const categories = new Intl.PluralRules(intlLocale(locale)).resolvedOptions().pluralCategories;
        for (const category of categories) {
          expect(forms![category]?.trim(), `${id} ${locale} ${category}`).toBeTruthy();
        }
        for (const template of Object.values(forms!)) {
          // Zero/one/two forms may spell the count out; every other
          // form must carry the formatted count.
          expect(template).not.toContain("{count} {count}");
        }
      }
    }
  });
  it("selects by the language's own rules, not English one/other", () => {
    expect(pluralText("en-AU", 1, "attachments")).toBe("1 attachment");
    expect(pluralText("en-AU", 2, "attachments")).toBe("2 attachments");
    expect(pluralCategory("ar-AE", 0)).toBe("zero");
    expect(pluralCategory("ar-AE", 2)).toBe("two");
    expect(pluralCategory("ar-AE", 5)).toBe("few");
    expect(pluralCategory("ar-AE", 20)).toBe("many");
    expect(pluralText("ar-AE", 5, "attachments")).toContain("مرفقات");
    expect(pluralText("ar-AE", 20, "attachments")).toContain("مرفقاً");
    expect(pluralCategory("id-ID", 1)).toBe("other");
    expect(pluralText("de-DE", 1, "lines")).toBe("1 Zeile");
    expect(pluralText("de-DE", 1000, "lines")).toBe("1.000 Zeilen");
  });
  it("no hardcoded joins, count announcements or percent suffixes in display code", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : []);
    const offenders: string[] = [];
    for (const file of [...walk("src/features"), ...walk("src/app")]) {
      const source = readFileSync(file, "utf8");
      // Display and error lists join through formatList/joinMessages
      // (Intl.ListFormat); no hardcoded comma/semicolon join remains
      // in display code. Canonical English sources joined in core
      // (posting problems) are split and re-joined localised by
      // localiseMessage, so they never render with "; ".
      if (/\.join\(", "\)/.test(source)) offenders.push(`${file}: comma join`);
      if (/\.join\("; "\)/.test(source)) offenders.push(`${file}: semicolon join`);
      if (/\.join\(" · "\)/.test(source)) offenders.push(`${file}: dot join`);
      // Count announcements select a plural form (pluralText), never
      // a formatted count glued to an English noun or an "s" ternary.
      if (/\$\{formatNumber\([^)]*\.length[^)]*\)\} [a-z]/.test(source)) offenders.push(`${file}: count announcement without plural form`);
      if (/\? "s" : ""/.test(source)) offenders.push(`${file}: English plural ternary`);
      if (/formatNumber\([^)]*\)\}%/.test(source)) offenders.push(`${file}: raw percent`);
      if (/\$\{L\("[^"]*"\)\} \$\{/.test(source)) offenders.push(`${file}: fragment concatenation`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("localised error joins and bidi isolation", () => {
  it("joins errors with the language's own separator", () => {
    expect(joinMessages("en-AU", ["No payroll rows", "No journal lines found"]))
      .toBe("No payroll rows, No journal lines found");
    const ar = joinMessages("ur-PK", ["No payroll rows", "No journal lines found"]);
    expect(ar).not.toContain("; ");
    expect(ar).not.toContain("No payroll");
    // Compound canonical errors re-join localised, never with "; ".
    expect(localiseMessage("ur-PK", "No payroll rows; No journal lines found")).toBe(ar);
  });
  it("user text renders inside <Bidi> and mono codes isolate in RTL", () => {
    const css = readFileSync("src/design/tokens.css", "utf8");
    expect(css).toContain("bdi { unicode-bidi: isolate; }");
    expect(css).toContain('[dir="rtl"] .font-mono { unicode-bidi: isolate; }');
    for (const file of [
      "src/features/journal/panel-work-queue.tsx",
      "src/features/journal/panel-documents.tsx",
      "src/features/journal/panel-bank-panel.tsx",
      "src/features/journal/panel-contacts-chart.tsx",
      "src/features/journal/panel-reports.tsx",
      "src/features/journal/panel-posted-entries.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("<Bidi>");
    }
  });
  it("core display sorts take a locale; identifier sorts stay deterministic", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".ts") && !e.name.endsWith(".test.ts") ? [`${dir}/${e.name}`] : []);
    const offenders: string[] = [];
    for (const file of walk("src/core")) {
      const source = readFileSync(file, "utf8");
      // Host-locale name sorting (localeCompare with undefined) is
      // banned in core; ISO dates, timestamps, device/id/code
      // identifiers sort deterministically and are allowlisted.
      for (const match of source.matchAll(/\.localeCompare\(([^)]*)\)/g)) {
        if (!/undefined/.test(match[1]!) && !/^(a|b|x|y)(\.doc)?\.(date|dueDate|receivedAt|device|id|code)\b/.test(match[1]!)) {
          offenders.push(`${file}: ${match[0]}`);
        }
        if (/undefined/.test(match[1]!)) offenders.push(`${file}: ${match[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
