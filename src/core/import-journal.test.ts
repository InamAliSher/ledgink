// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseJournalCsv } from "./import-journal";
describe("journal import", () => {
  it("parses Xero style", () => {
    const csv = "Date,Account,Description,Debit,Credit\n24/12/2026,5000 Rent,Office rent,85000.00,\n24/12/2026,1010 Bank,, ,85000.00";
    const r = parseJournalCsv(csv, "PKR", () => "x");
    expect(r.source).toBe("Xero");
    expect(r.date).toBe("2026-12-24");
    expect(r.lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
  it("parses QuickBooks style and refuses bad headers", () => {
    const csv = "Date,Transaction Type,Num,Name,Account,Debit,Credit\n12/24/2026,Journal,1,,5000 Rent,100.00,\n12/24/2026,Journal,1,,1010 Bank,,100.00";
    const r = parseJournalCsv(csv, "PKR", () => "x");
    expect(r.source).toBe("QuickBooks Online");
    expect(r.date).toBe("2026-12-24");
    expect(parseJournalCsv("a,b,c\n1,2,3", "PKR", () => "x").errors.length).toBeGreaterThan(0);
  });
});
