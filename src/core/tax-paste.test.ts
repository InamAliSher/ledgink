// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { computeTaxLines, divHalfUp, packFor } from "./tax";
import { applyPaste, MAX_PASTE_ROWS, parsePaste } from "./paste";
import type { JournalLine } from "./journal";

const line = (amountMinor: bigint, taxCode?: string): JournalLine =>
  ({ id: Math.random().toString(), account: "5000 Rent", description: "", amountMinor, taxCode });

describe("tax packs as data", () => {
  it("AU GST exclusive and inclusive", () => {
    const au = packFor("AU");
    expect(computeTaxLines([line(-100000n, "GST")], packFor("AU")).drafts[0]?.amountMinor).toBe(-10000n);
    // 110.00 gross incl 10% -> tax 10.00
    expect(computeTaxLines([line(-11000n, "GST-INC")], au).drafts[0]?.amountMinor).toBe(-1000n);
  });
  it("PK 18% and group-level half-up rounding", () => {
    const pk = packFor("PK");
    // three lines of 0.03: per-line tax rounds to 0.01 each (0.03 total),
    // group tax on 0.09 at 18% = 0.0162 -> 0.02. Group wins.
    const drafts = computeTaxLines([line(3n, "GST18"), line(3n, "GST18"), line(3n, "GST18")], pk).drafts;
    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.amountMinor).toBe(2n);
    expect(divHalfUp(5n, 10n)).toBe(1n);
    expect(divHalfUp(-5n, 10n)).toBe(-1n);
  });
  it("IN parallel CGST+SGST components", () => {
    const drafts = computeTaxLines([line(-100000n, "GST18")], packFor("IN")).drafts;
    expect(drafts.map((d) => d.amountMinor)).toEqual([-9000n, -9000n]);
    expect(drafts.map((d) => d.description.split(" ")[0])).toEqual(["CGST", "SGST"]);
  });
  it("zero/exempt produce no tax line; unknown codes reported; RC pair cancels", () => {
    const gb = packFor("GB");
    expect(computeTaxLines([line(1000n, "ZERO"), line(1000n, "EXEMPT")], gb).drafts).toHaveLength(0);
    expect(computeTaxLines([line(1000n, "NOPE")], gb).unknownCodes).toEqual(["NOPE"]);
    const rc = computeTaxLines([line(100000n, "RC")], gb).drafts;
    expect(rc.reduce((n, d) => n + d.amountMinor, 0n)).toBe(0n);
  });
});

describe("paste", () => {
  it("parses TSV with header, tax column and parenthesised negatives", () => {
    const preview = parsePaste(
      "Account\tDescription\tTax\tDebit\tCredit\n5000 Rent\tDecember\tGST18\t85,000.00\t\n1010 Bank\t\t\t\t(85,000.00)",
      "PKR",
    );
    expect(preview.errorCount).toBe(0);
    expect(preview.rows[0]).toMatchObject({ account: "5000 Rent", taxCode: "GST18", debit: 8500000n });
    expect(preview.rows[1]?.credit).toBe(-8500000n);
  });
  it("parses quoted CSV and flags bad cells without dropping rows", () => {
    const preview = parsePaste('"5000 Rent","Rent, December",100.005,\n,No account,,50.00', "PKR");
    expect(preview.rows).toHaveLength(2);
    expect(preview.rows[0]?.description).toBe("Rent, December");
    expect(preview.rows[0]?.errors.join()).toMatch(/precision|rounded/i);
    expect(preview.rows[1]?.errors.join()).toMatch(/Account missing/);
  });
  it("applyPaste fills from start row and extends, signed correctly", () => {
    const preview = parsePaste("5000 Rent\tDec\t100.00\t\n1010 Bank\t\t\t100.00", "PKR");
    let n = 0;
    const applied = applyPaste([line(0n)], 0, preview, () => `new${n++}`);
    expect(applied).toHaveLength(2);
    expect(applied[0]?.amountMinor).toBe(10000n);
    expect(applied[1]?.amountMinor).toBe(-10000n);
  });
});

describe("paste column mapping", () => {
  it("maps reordered headers and signed amount", () => {
    const preview = parsePaste(
      "Credit,Account,Amount,Description,Tax code\n,5000 Rent,85000.00,December rent,GST18\n,1010 Bank,-85000.00,Paid,",
      "PKR");
    expect(preview.errorCount).toBe(0);
    expect(preview.rows[0]).toMatchObject({ account: "5000 Rent", description: "December rent", taxCode: "GST18", debit: 8500000n, credit: 0n });
    expect(preview.rows[1]).toMatchObject({ account: "1010 Bank", debit: 0n, credit: 8500000n });
  });
});

describe("input output tax accounts", () => {
  it("purchase tax debits receivable, sale credits payable", () => {
    expect(computeTaxLines([line(100000n, "GST")], packFor("AU")).drafts[0]?.account).toBe("2110 Tax receivable");
    expect(computeTaxLines([line(-100000n, "GST")], packFor("AU")).drafts[0]?.account).toBe("2100 Tax payable");
  });
});

describe("withholding codes", () => {
  it("PK WHT and IN TDS post to 2120", () => {
    expect(computeTaxLines([line(100000n, "WHT")], packFor("PK")).drafts[0]?.account).toBe("2120 Withholding tax payable");
    expect(computeTaxLines([line(100000n, "TDS")], packFor("IN")).drafts[0]?.amountMinor).toBe(2000n);
  });
  it("paste caps rows, fields and total size with a truncated flag", () => {
    const many = Array.from({ length: MAX_PASTE_ROWS + 5 }, () => "5000 Rent\tDec\t1.00\t").join("\n");
    const preview = parsePaste(many, "PKR");
    expect(preview.rows).toHaveLength(MAX_PASTE_ROWS);
    expect(preview.truncated).toBe(true);
    expect(preview.errorCount).toBeGreaterThan(0);
    const wide = parsePaste("A".repeat(500) + "\t" + "d".repeat(2000) + "\t1.00\t", "PKR");
    expect(wide.rows[0]!.account).toHaveLength(200);
    expect(wide.rows[0]!.description).toHaveLength(1000);
    expect(parsePaste("5000 Rent\tDec\t1.00\t", "PKR").truncated).toBe(false);
  });
});
