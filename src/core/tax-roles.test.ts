// SPDX-License-Identifier: Apache-2.0
// Tax pack components carry chart roles, not fixed codes: a renumbered
// chart posts tax to its own accounts, and books saved before the
// distinct tax roles still resolve by legacy role plus name.
import { describe, expect, it } from "vitest";
import { computeTaxLines, packFor, taxAccountLabel } from "./tax";
import { docPostingLines, type Document } from "./documents";
import { payrollLines } from "./payroll";
import { depreciationLines } from "./assets";
import { revaluationLines } from "./fx-revaluation";

const line = (amountMinor: bigint, taxCode: string) =>
  ({ id: "l", account: "4000 Sales", description: "", amountMinor, taxCode });

const renumbered = [
  { code: "7200", name: "GST payable", role: "tax_payable" },
  { code: "7210", name: "GST receivable", role: "tax_receivable" },
  { code: "7220", name: "WHT payable", role: "withholding_tax_payable" },
  { code: "7230", name: "WHT receivable", role: "withholding_tax_receivable" },
  { code: "1300", name: "Trade debtors", role: "ar_control" },
  { code: "2300", name: "Trade creditors", role: "ap_control" },
];

describe("tax components resolve by chart role", () => {
  it("output, input and withholding follow the renumbered chart", () => {
    expect(computeTaxLines([line(-100000n, "GST")], packFor("AU"), renumbered)
      .drafts[0]?.account).toBe("7200 GST payable");
    expect(computeTaxLines([line(100000n, "GST")], packFor("AU"), renumbered)
      .drafts[0]?.account).toBe("7210 GST receivable");
    expect(computeTaxLines([line(100000n, "WHT")], packFor("PK"), renumbered)
      .drafts[0]?.account).toBe("7220 WHT payable");
    // Reverse charge pair lands on receivable and payable roles.
    const rc = computeTaxLines([line(100000n, "RC")], packFor("GB"), renumbered).drafts;
    expect(rc.map((d) => d.account)).toEqual(["7210 GST receivable", "7200 GST payable"]);
  });
  it("legacy books with one tax role resolve by name, seed label last", () => {
    const legacy = [
      { code: "2100", name: "Tax payable", role: "tax_payable" },
      { code: "2110", name: "Tax receivable", role: "tax_payable" },
      { code: "2120", name: "Withholding tax payable", role: "tax_payable" },
    ];
    expect(taxAccountLabel(legacy, "tax_payable")).toBe("2100 Tax payable");
    expect(taxAccountLabel(legacy, "tax_receivable")).toBe("2110 Tax receivable");
    expect(taxAccountLabel(legacy, "withholding_tax_payable")).toBe("2120 Withholding tax payable");
    expect(taxAccountLabel(undefined, "tax_receivable")).toBe("2110 Tax receivable");
    expect(taxAccountLabel(
      [{ code: "7210", name: "GST receivable", role: "tax_receivable", archived: true }],
      "tax_receivable")).toBe("2110 Tax receivable");
  });
  it("document withholding flips receivable on invoices, payable on bills", () => {
    const base: Document = {
      id: "d", number: "INV-1", kind: "invoice", contact: "Acme",
      date: "2027-01-01", dueDate: "2027-01-15", status: "draft",
      paidMinor: 0n, entrySeq: null,
      lines: [{ description: "Services", account: "4000 Sales", amountMinor: 100000n, taxCode: "WHT" }],
    };
    let n = 0;
    const invoice = docPostingLines(base, packFor("PK"), () => `i${++n}`, renumbered);
    expect(invoice.some((l) => l.account === "7230 WHT receivable")).toBe(true);
    const bill = docPostingLines({ ...base, kind: "bill" }, packFor("PK"), () => `b${++n}`, renumbered);
    expect(bill.some((l) => l.account === "7220 WHT payable")).toBe(true);
    expect(invoice.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
    expect(bill.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
  });
});

describe("audit sweep builders resolve by chart role", () => {
  it("payroll tax withheld is withholding payable, not output tax", () => {
    let n = 0;
    const lines = payrollLines(
      [{ employee: "Ada", grossMinor: 200000n, taxMinor: 30000n, superMinor: 0n, netMinor: 170000n }],
      () => `p${++n}`, "AU", renumbered);
    expect(lines.some((l) => l.account === "7220 WHT payable" && l.amountMinor === -30000n)).toBe(true);
    expect(lines.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
  });
  it("depreciation and FX revaluation follow the chart", () => {
    const chart = [...renumbered,
      { code: "6500", name: "Depreciation", role: "expense" },
      { code: "1550", name: "Accumulated depreciation", role: "fixed_asset" }];
    const dep = depreciationLines(
      { id: "a", name: "Laptop", costMinor: 120000n, lifeYears: 1, monthsDepreciated: 0 },
      () => "d", chart);
    expect(dep.map((l) => l.account)).toEqual(["6500 Depreciation", "1550 Accumulated depreciation"]);
    const doc: Document = {
      id: "d", number: "INV-2", kind: "invoice", contact: "Acme",
      date: "2027-01-01", dueDate: "2027-01-15", status: "posted",
      paidMinor: 0n, entrySeq: 1, lines: [],
    };
    const fx = revaluationLines([{ doc, diffMinor: 500n }], "1.1", () => "f", renumbered);
    expect(fx[0]?.account).toBe("1300 Trade debtors");
  });
});
