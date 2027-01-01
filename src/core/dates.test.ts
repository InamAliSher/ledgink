// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { currentMonthIso, formatDate, todayIso } from "./dates";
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
