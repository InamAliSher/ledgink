// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { MAX_JOURNAL_IMPORT_ERRORS, MAX_JOURNAL_IMPORT_ROWS, parseJournalCsv } from "./import-journal";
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
  it("caps rows, errors and field lengths, reports truncation", () => {
    const header = "Date,Account,Description,Debit,Credit";
    const rows = [header, ...Array.from({ length: MAX_JOURNAL_IMPORT_ROWS + 5 },
      () => "24/12/2026,5000 Rent,Office,1.00,")];
    const capped = parseJournalCsv(rows.join("\n"), "PKR", () => "x");
    expect(capped.lines).toHaveLength(MAX_JOURNAL_IMPORT_ROWS);
    expect(capped.errors.at(-1)).toContain("Journal import stopped at");
    const bad = parseJournalCsv([header,
      ...Array.from({ length: MAX_JOURNAL_IMPORT_ERRORS + 50 },
        () => "24/12/2026,,Office,1.00,")].join("\n"), "PKR", () => "x");
    expect(bad.errors).toHaveLength(MAX_JOURNAL_IMPORT_ERRORS + 1);
    const long = parseJournalCsv(
      `${header}\n24/12/2026,${"A".repeat(300)},${"D".repeat(2_000)},1.00,`, "PKR", () => "x");
    expect(long.lines[0]?.account).toHaveLength(200);
    expect(long.lines[0]?.description).toHaveLength(1_000);
  });
});
