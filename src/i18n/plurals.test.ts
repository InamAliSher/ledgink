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

describe("display count plurals and unit formatting", () => {
  it("display counts select plural forms with locale digits", () => {
    expect(pluralText("en-AU", 1, "employeesCount")).toBe("1 employee");
    expect(pluralText("en-AU", 2, "employeesCount")).toBe("2 employees");
    // Arabic two/few/many forms differ; digits stay Western (latn)
    // per the app-wide ar/ur digit policy in locales.ts.
    expect(pluralText("ar-AE", 2, "employeesCount")).toBe("موظفان");
    expect(pluralText("ar-AE", 5, "daysOverdue")).toContain("5");
    expect(pluralText("ar-AE", 5, "daysOverdue")).not.toBe(pluralText("ar-AE", 20, "daysOverdue"));
    expect(pluralText("ar-AE", 23, "reminderInvoiceOverdue", { number: "INV-1", date: "x" }))
      .toContain("23");
    expect(pluralText("ur-PK", 1, "employeesCount")).toContain("ملازم");
    expect(pluralText("ur-PK", 2, "employeesCount")).toContain("ملازمین");
    expect(pluralText("de-DE", 1000, "commandsCount")).toBe("1.000 Befehle");
  });
  it("units and ranges format per locale, never Latin suffixes", async () => {
    const { formatRange, formatUnit } = await import("../core/dates");
    expect(formatUnit(2.5, "hour", "de-DE")).toContain("2,5");
    expect(formatUnit(200, "kilobyte", "fr-FR")).toContain("ko");
    expect(formatUnit(1.5, "megabyte", "fr-FR")).toContain("1,5");
    expect(formatUnit(200, "kilobyte", "ar-AE")).toContain("كيلوبايت");
    // Range digits follow the same pinned-latn policy as money.
    expect(formatRange(1, 30, "ar-AE")).toBe("1–30");
    expect(formatRange(1000, 2000, "de-DE")).toBe("1.000–2.000");
    expect(formatRange(31, 60, "en-AU")).toBe("31–60");
  });
  it("no display count template, unit suffix or raw count fill remains", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`)
          : /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts") ? [`${dir}/${e.name}`] : []);
    const offenders: string[] = [];
    // Hardcoded numerals in catalog templates are allowlisted only
    // where the numeral is data, not a count: example-only sample
    // data, tax box codes (1A, Box 6, G11, GST15), setup step
    // numbers, the F8 key name, file-format names/versions
    // (CAMT.053, MT940, UBL 2.1) and the +5/-3 expression example.
    const numeralAllowlist = [
      /^Example only/, /^(?:Box \d|G\d+|\d[AB])\b/, /^\d · /,
      /F8/, /CAMT\.053|MT940|UBL 2\.1/, /^\+5 or -3$/,
      /Starter (?:boxes|summary|worksheet).*?(?:Box \d|GST15|G1)/,
    ];
    for (const file of [...walk("src/features"), ...walk("src/app"), ...walk("src/core")]) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/\bL\("((?:[^"\\]|\\.)*)"\)/g)) {
        const key = JSON.parse(`"${match[1]}"`) as string;
        // A count placeholder glued to a plural noun in a catalog
        // template cannot select a plural form; route through
        // pluralText instead.
        if (/\{(?:count|days|rows|employees|entries|documents|contacts|items|accounts|approvals|merged|posted|refused)\}[^"]*\b(?:days|rows|employees|entries|documents|contacts|items|accounts|approvals|commands|errors|lines|months)\b/.test(key)) {
          offenders.push(`${file}: count template "${key}"`);
        }
        if (/\}[hy]\b|\} (?:KB|MB)\b/.test(key)) offenders.push(`${file}: unit suffix "${key}"`);
        if (/\d/.test(key) && !numeralAllowlist.some((re) => re.test(key))) {
          offenders.push(`${file}: hardcoded numeral "${key}"`);
        }
      }
      // Raw numeric fill values for counts skip locale digits.
      for (const match of source.matchAll(/\{\s*(?:count|days|merged|posted|refused):\s*([a-zA-Z][\w.]*)(?:[,}])/g)) {
        if (!/^(?:formatNumber|formatUnit|pluralText)$/.test(match[1]!)) {
          offenders.push(`${file}: raw count fill ${match[0]}`);
        }
      }
      // Native date/month pickers follow the interface language.
      for (const match of source.matchAll(/<input[^>]*type="(?:date|month)"[^>]*>/g)) {
        if (!/lang=\{locale\}/.test(match[0])) offenders.push(`${file}: native date/month without lang`);
      }
    }
    expect(offenders).toEqual([]);
  });
  it("meta description and trial-balance CSV follow the interface language", () => {
    const app = readFileSync("src/app/App.tsx", "utf8");
    expect(app).toContain('meta[name="description"]');
    expect(app).toContain('meta[property="og:description"]');
    const reports = readFileSync("src/features/journal/panel-reports.tsx", "utf8");
    expect(reports).toContain("exponentFor(currency)");
    expect(reports).toContain('[L("Account"), L("Amount")]');
    expect(reports).toContain("localiseAccountLabel(locale, account)");
    expect(reports).not.toContain("reportCsv([...balancesOf(asAt)].map(([account, amount]) => ({ account, amount })), 2)");
  });
});
