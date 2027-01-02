// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { currentMonthIso, dayDiff, formatDate, formatList, formatMonth, formatNumber, formatPercent, formatTime, formatTimestamp, todayIso } from "./dates";
describe("formatDate", () => {
  it("one format, western digits in Urdu", () => {
    expect(formatDate("2026-12-31", "en-AU")).toBe("31 Dec 2026");
    expect(formatDate("2026-12-31", "ur-PK")).toContain("2026");
    expect(formatDate("not-a-date", "en-AU")).toBe("not-a-date");
  });
});

import postedPanel from "../features/journal/panel-posted-entries.tsx?raw";
import bankRulesPanel from "../features/journal/panel-bank-rules-panel.tsx?raw";
import statementPanel from "../features/journal/panel-statement-panel.tsx?raw";
import recurringPanel from "../features/journal/panel-recurring-panel.tsx?raw";
import receiptPanel from "../features/journal/panel-receipt-panel.tsx?raw";
import journalScreen from "../features/journal/JournalScreen.tsx?raw";
import journalNotices from "../features/journal/panel-journal-notices.tsx?raw";
describe("formatDate rollout", () => {
  it("remaining panels display via formatDate, no raw ISO date", () => {
    for (const src of [postedPanel, bankRulesPanel, statementPanel, recurringPanel, receiptPanel, journalNotices]) {
      expect(src).toContain("formatDate(");
    }
    expect(postedPanel).not.toContain("{entry.date}");
    expect(bankRulesPanel).not.toContain("{l.date}");
    expect(statementPanel).not.toContain("{r.doc.date}");
    expect(recurringPanel).not.toContain("next {r.nextDate}");
    expect(journalScreen).not.toContain("Period locked to {lockDate}");
  });
});

describe("todayIso", () => {
  it("uses local calendar date, not UTC", () => {
    expect(todayIso(new Date(2027, 0, 1, 0, 30))).toBe("2027-01-01");
    expect(currentMonthIso(new Date(2027, 0, 1, 0, 30))).toBe("2027-01");
  });
});

// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";
describe("formatNumber and formatMonth", () => {
  it("grouping and decimal separator follow the locale", () => {
    expect(formatNumber(1234567, "en-AU")).toBe("1,234,567");
    expect(formatNumber(1234.5, "de-DE")).toBe("1.234,5");
    expect(formatNumber(1234567, "ur-PK")).toBe("1,234,567");
  });
  it("period renders as localised month and year", () => {
    expect(formatMonth("2027-01", "en-AU")).toBe("Jan 2027");
    expect(formatMonth("2027-01", "de-DE")).toContain("2027");
    expect(formatMonth("not-a-month", "en-AU")).toBe("not-a-month");
  });
  it("no raw count, quantity or period interpolation in JSX", () => {
    // Entry sequence numbers and document numbers are identifiers and
    // stay raw by design; counts and quantities must formatNumber.
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) => e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : []);
    const raw = /\{\s*[a-zA-Z0-9_.]*\.(?:length|quantity|employees|lifeYears|monthsDepreciated)\s*\}\s*\{L\(|\{\s*period\s*\}:|\{\s*assertion\.date\s*\}|String\([a-zA-Z]+\.length\)|\{ (?:count|total|matched|days|hours|accrued|taken|percent|confidence): (?![a-zA-Z]+\()[a-zA-Z0-9_.()]+(?:\.length|Hours|Days|Count|confidence)|\{ month: r\.month \}|\{ line: i \+ 1 \}|\{ row: focus\.r|\$\{(?:[a-zA-Z0-9_.]*\.length|period)\} (?:employees|lines|rows|bank lines|commands|entries|recurring|account)/;
    // Stored activity records keep canonical English source counts and
    // localise at render; transient announcements format at creation.
    const offenders = walk("src").filter((f) => raw.test(
      readFileSync(f, "utf8").split("\n").filter((line: string) => !line.includes("record(`")).join("\n")));
    expect(offenders).toEqual([]);
  });
});

describe("formatTimestamp", () => {
  it("renders a stored UTC instant in local time, invalid passes through", () => {
    const local = new Date(2026, 11, 31, 23, 45);
    const text = formatTimestamp(local.toISOString(), "en-AU");
    expect(text).toContain("31 Dec 2026");
    expect(text).toMatch(/11:45/);
    expect(formatTime(local.toISOString(), "en-AU")).toMatch(/11:45/);
    expect(formatTimestamp("not-a-time", "en-AU")).toBe("not-a-time");
  });
  it("no raw UTC timestamp slices or display-label lowercasing in features", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) => e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []);
    const offenders = walk("src/features").filter((f) => {
      const src = readFileSync(f, "utf8");
      return /\.at\.slice\(|savedAt\.slice\(|toLocale(?:String|TimeString|DateString)\(|Label\([^)]*\)\.toLowerCase\(\)/.test(src);
    });
    expect(offenders).toEqual([]);
  });
});

describe("formatPercent and formatList", () => {
  it("percent sign, spacing and digits follow the locale", () => {
    expect(formatPercent(12, "en-AU", 0)).toBe("12%");
    expect(formatPercent(12.5, "de-DE")).toContain("12,5");
    expect(formatPercent(12.5, "de-DE")).toContain("%");
    expect(formatPercent(100, "fr-FR", 0)).toContain("100");
  });
  it("lists use each language's separator and conjunction", () => {
    expect(formatList(["A", "B", "C"], "en-AU")).toBe("A, B and C");
    expect(formatList(["A", "B"], "de-DE")).toBe("A und B");
    expect(formatList(["A", "B", "C"], "en-AU", "unit")).toBe("A, B, C");
    expect(formatList([], "en-AU")).toBe("");
    expect(formatList(["A"], "ur-PK")).toBe("A");
  });
});

describe("invalid calendar dates never roll over", () => {
  it("formatDate/formatMonth pass impossible dates through unchanged", () => {
    expect(formatDate("2027-02-31", "en-AU")).toBe("2027-02-31");
    expect(formatDate("2027-04-31", "en-AU")).toBe("2027-04-31");
    expect(formatDate("2028-02-29", "en-AU")).toBe("29 Feb 2028");
    expect(formatMonth("2027-13", "en-AU")).toBe("2027-13");
    expect(formatMonth("2027-00", "en-AU")).toBe("2027-00");
  });
});

describe("dayDiff", () => {
  it("validated stored-date arithmetic, never Date.parse rollover", () => {
    expect(dayDiff("2026-12-24", "2027-01-24")).toBe(31);
    expect(dayDiff("2027-01-24", "2026-12-24")).toBe(-31);
    expect(dayDiff("2028-02-28", "2028-03-01")).toBe(2);
    expect(dayDiff("2027-02-31", "2027-03-01")).toBeNull();
    expect(dayDiff("2027-01-01", "2027-13-01")).toBeNull();
    expect(dayDiff("not-a-date", "2027-01-01")).toBeNull();
  });
  it("no Date.parse on stored dates in core", () => {
    const offenders = readdirSync("src/core")
      .filter((f: string) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .filter((f: string) => /Date\.parse\(/.test(readFileSync(`src/core/${f}`, "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("early years stay in their own century", () => {
  it("formatDate/formatMonth/dayDiff never map 0099 onto 1999", () => {
    // Date.UTC(99, ...) means 1999; stored 4-digit years below 100
    // must render and subtract as themselves.
    expect(formatDate("0099-01-15", "en-AU")).toBe("15 Jan 99");
    expect(formatDate("0099-01-15", "en-AU")).not.toContain("1999");
    expect(formatDate("0001-06-01", "en-AU")).not.toContain("1901");
    expect(formatMonth("0099-01", "en-AU")).not.toContain("1999");
    expect(dayDiff("0099-01-15", "0099-02-14")).toBe(30);
    expect(dayDiff("0099-12-31", "0100-01-01")).toBe(1);
  });
  it("no raw Date.UTC(year, ...) outside the leap-year constructor", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) => e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts") ? [`${dir}/${e.name}`] : []);
    const offenders = walk("src").filter((f) =>
      /Date\.UTC\((?!2000,)/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
