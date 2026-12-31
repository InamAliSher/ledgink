// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { docPostingLines, docTotal, type Document } from "./documents";
import { packFor } from "./tax";
import { revaluationLines, revaluations } from "./fx-revaluation";
import { loanPaymentLines, amortisation } from "./loan";
let n = 0; const id = () => `x${++n}`;
const doc = (kind: Document["kind"], amount: bigint, taxCode: string): Document => ({
  id: "d1", number: "INV-1", kind, contact: "Acme", date: "2026-12-01", dueDate: "2026-12-31",
  lines: [{ description: "Work", account: kind === "invoice" ? "4000 Sales" : "5000 Rent", amountMinor: amount, taxCode }],
  status: "draft", paidMinor: 0n, entrySeq: null,
});
describe("audit fixes", () => {
  it("inclusive GST invoice total stays gross", () => {
    const d = doc("invoice", 11000n, "GST-INC");
    expect(docTotal(d, packFor("AU"))).toBe(11000n);
    const lines = docPostingLines(d, packFor("AU"), id);
    expect(lines.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
    expect(lines.find((l) => l.account === "4000 Sales")?.amountMinor).toBe(-10000n);
  });
  it("withholding invoice reduces receivable", () => {
    const d = doc("invoice", 10000n, "WHT");
    expect(docTotal(d, packFor("PK"))).toBe(9550n);
    const lines = docPostingLines(d, packFor("PK"), id);
    expect(lines.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
    expect(lines.some((l) => l.account.includes("receivable") && l.amountMinor === 450n)).toBe(true);
  });
  it("unknown tax code is refused", () => {
    expect(() => docTotal(doc("invoice", 10000n, "NOPE"), packFor("AU"))).toThrow(/Unknown tax code/);
  });
  it("bill FX revaluation credits payable when rate rises", () => {
    const d = { ...doc("bill", 10000n, "ZERO"), status: "posted" as const, currency: "USD", rate: "278.50" };
    const rows = revaluations([d], packFor("PK"), "USD", "285.00");
    const lines = revaluationLines(rows, "285.00", id);
    expect(lines.find((l) => l.account.includes("payable"))?.amountMinor).toBe(-65000n);
  });
  it("zero-interest loan payment has no zero line", () => {
    const rows = amortisation(120000n, 0, 12);
    expect(loanPaymentLines(rows[0]!, id).every((l) => l.amountMinor !== 0n)).toBe(true);
  });
});
