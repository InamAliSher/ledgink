// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { formatDate } from "./dates";
describe("formatDate", () => {
  it("one format, western digits in Urdu", () => {
    expect(formatDate("2026-12-31", "en-AU")).toBe("31 Dec 2026");
    expect(formatDate("2026-12-31", "ur-PK")).toContain("2026");
    expect(formatDate("not-a-date", "en-AU")).toBe("not-a-date");
  });
});

import postedPanel from "../features/journal/panels-a.tsx?raw";
import bankRulesPanel from "../features/journal/panels-d.tsx?raw";
import statementPanel from "../features/journal/panels-o.tsx?raw";
import recurringPanel from "../features/journal/panels-ad.tsx?raw";
import receiptPanel from "../features/journal/panels-aa.tsx?raw";
import journalScreen from "../features/journal/JournalScreen.tsx?raw";
describe("formatDate rollout", () => {
  it("remaining panels display via formatDate, no raw ISO date", () => {
    for (const src of [postedPanel, bankRulesPanel, statementPanel, recurringPanel, receiptPanel, journalScreen]) {
      expect(src).toContain("formatDate(");
    }
    expect(postedPanel).not.toContain("{entry.date}");
    expect(bankRulesPanel).not.toContain("{l.date}");
    expect(statementPanel).not.toContain("{r.doc.date}");
    expect(recurringPanel).not.toContain("next {r.nextDate}");
    expect(journalScreen).not.toContain("Period locked to {lockDate}");
  });
});
