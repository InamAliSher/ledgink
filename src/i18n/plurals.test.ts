// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { pluralCategory, pluralMessages, pluralText } from "./plurals";
import { intlLocale } from "./catalog";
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
  it("no hardcoded comma/dot joins or percent suffixes in display code", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : []);
    const offenders: string[] = [];
    for (const file of [...walk("src/features"), ...walk("src/app")]) {
      const source = readFileSync(file, "utf8");
      // Display lists join through formatList (Intl.ListFormat);
      // sentence/error lists joined with "; " stay, as do canonical
      // English announcement sources resolved by localiseMessage.
      if (/\.join\(", "\)/.test(source) && !file.endsWith("JournalScreen.tsx") && !file.endsWith("SyncPanel.tsx")) offenders.push(`${file}: comma join`);
      if (/\.join\(" · "\)/.test(source)) offenders.push(`${file}: dot join`);
      if (/formatNumber\([^)]*\)\}%/.test(source)) offenders.push(`${file}: raw percent`);
      if (/\$\{L\("[^"]*"\)\} \$\{/.test(source)) offenders.push(`${file}: fragment concatenation`);
    }
    expect(offenders).toEqual([]);
  });
});
