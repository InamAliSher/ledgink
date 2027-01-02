// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { currentMonthIso, formatDate, formatMonth, formatNumber, todayIso } from "./dates";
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
