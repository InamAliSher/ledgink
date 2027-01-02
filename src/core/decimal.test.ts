// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { canonicalDecimal, parseDecimal, parseDecimalRational } from "./decimal";
import { parseMoney } from "./money";
import { parseRate } from "./fx";
import { parseTimesheet, timesheetAmountMinor } from "./timesheet";
import { mileageAmountMinor } from "./mileage";

// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";

describe("shared decimal parser", () => {
  it("reads Urdu, Arabic-Indic and Devanagari digits with their separators", () => {
    expect(parseDecimal("۷٫۵", "ur-PK")).toBe(7.5); // Urdu digits, Arabic decimal
    expect(parseDecimal("١٬٢٣٤٫٥٦", "ar-AE")).toBe(1234.56);
    expect(parseDecimal("१२.५", "hi-IN")).toBe(12.5);
    expect(parseDecimal("-۳", "ur-PK")).toBe(-3);
    expect(canonicalDecimal("۰۱۲٫۵۰", "ur-PK")).toBe("12.50");
  });

  it("resolves decimal comma versus grouping by locale, then by shape", () => {
    expect(parseDecimal("1,5", "de-DE")).toBe(1.5);
    expect(parseDecimal("1,500", "de-DE")).toBe(1.5);
    expect(parseDecimal("1.500", "de-DE")).toBe(1500);
    expect(parseDecimal("1,500", "en-AU")).toBe(1500);
    expect(parseDecimal("12,50", "en-AU")).toBe(12.5);
    expect(parseDecimal("1.234,56", "de-DE")).toBe(1234.56);
    expect(parseDecimal("1,234.56", "en-AU")).toBe(1234.56);
    expect(parseDecimal("1 234,5", "fr-FR")).toBe(1234.5);
    expect(parseDecimal("+2,5", "es-ES")).toBe(2.5);
  });

  it("rejects junk and keeps plain money decimal commas honest", () => {
    for (const bad of ["", "abc", "1..2", "1,2,3", "--1", "1e3", "12%"]) {
      expect(parseDecimal(bad, "de-DE"), bad).toBeNull();
    }
    const money = parseMoney("12,50", "EUR");
    expect(money.ok && money.amountMinor).toBe(1250n);
    const grouped = parseMoney("1,234.56", "PKR");
    expect(grouped.ok && grouped.amountMinor).toBe(123456n);
  });

  it("feeds exact rational rates, hours and kilometres", () => {
    expect(parseDecimalRational("۰٫۰۰۶۶", "ur-PK")).toEqual({ num: 66n, den: 10000n });
    expect(parseRate("278,50")).toEqual({ num: 27850n, den: 100n });
    expect(parseRate("۰")).toBeNull();
    const { rows, errors } = parseTimesheet(
      'description,hours,rate\nDesign,"۷,۵","2,50"', "de-DE");
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ description: "Design", hours: "7.5", rate: "2.50" }]);
    expect(timesheetAmountMinor("1.005", 10000n)).toBe(10050n);
    expect(mileageAmountMinor("۴۲٫۵", 8800n)).toBe(374000n);
  });

  it("guard: no handler parses a user decimal with Number() again", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) => e.isDirectory()
        ? walk(`${dir}/${e.name}`)
        : /\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".test.ts") ? [`${dir}/${e.name}`] : []);
    const raw = /Number\((?:quantity|deltaText|countedText|lifeText|hours|rate|months|intervalDays)(?:\s*\|\||\))/;
    const offenders = walk("src")
      .filter((f: string) => !f.startsWith("src/i18n/dict/"))
      .filter((f: string) => raw.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
    for (const file of [
      "src/features/journal/ScreenPanels.tsx",
      "src/features/journal/panel-leave-panel.tsx",
      "src/features/journal/panel-loan-panel.tsx",
      "src/features/journal/panel-super-panel.tsx",
      "src/features/journal/screen-panels-more.tsx",
      "src/features/journal/screen-panels-tail.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("parseDecimal(");
    }
  });
});
