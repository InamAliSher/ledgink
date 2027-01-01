// SPDX-License-Identifier: Apache-2.0
// AU pack fixtures: hand-computed GST amounts. This proves arithmetic
// against the pack data only; it is not a filing claim.
import { describe, expect, it } from "vitest";
import { computeTaxLines, packFor } from "./tax";
import { parsePayrollCsv, payrollLines, payrollSummary } from "./payroll";
import { makePayslip } from "./payslip";
const line = (account: string, amountMinor: bigint, taxCode: string) =>
  ({ id: account, account, description: "", amountMinor, taxCode });
describe("AU GST pack fixtures", () => {
  const au = packFor("AU");
  it("exclusive sale: GST 10% credited to tax payable", () => {
    const { drafts, unknownCodes } = computeTaxLines([line("4000 Sales", -100000n, "GST")], au);
    expect(unknownCodes).toEqual([]);
    expect(drafts).toEqual([expect.objectContaining({ account: "2100 Tax payable", amountMinor: -10000n })]);
  });
  it("inclusive purchase: GST component debited to tax receivable", () => {
    // 110.00 gross includes 10.00 GST.
    const { drafts } = computeTaxLines([line("5000 Rent", 11000n, "GST-INC")], au);
    expect(drafts[0]).toEqual(expect.objectContaining({ account: "2110 Tax receivable", amountMinor: 1000n }));
  });
  it("group rounding is half-up once per code, not per line", () => {
    // Two 0.05 sales: per-line GST would round 0.5c up twice to 2c;
    // grouped base 0.10 gives exactly 1c.
    const { drafts } = computeTaxLines(
      [line("4000 Sales", -5n, "GST"), line("4000 Sales", -5n, "GST")], au);
    expect(drafts[0]!.amountMinor).toBe(-1n);
  });
  it("GST-free and export produce no tax; unknown codes are reported", () => {
    const { drafts, unknownCodes } = computeTaxLines(
      [line("4000 Sales", -5000n, "FRE"), line("4000 Sales", -5000n, "EXP"),
       line("4000 Sales", -5000n, "NOPE")], au);
    expect(drafts).toEqual([]);
    expect(unknownCodes).toEqual(["NOPE"]);
  });
  it("net GST position: output less input", () => {
    const { drafts } = computeTaxLines(
      [line("4000 Sales", -100000n, "GST"), line("5000 Rent", 55000n, "GST-INC")], au);
    const net = drafts.reduce((n, d) => n + d.amountMinor, 0n);
    expect(net).toBe(-5000n); // 100.00 payable less 50.00 receivable
  });
});
describe("payroll liabilities and payslips", () => {
  it("payroll journal balances with tax and super liabilities", () => {
    const { rows, errors } = parsePayrollCsv(
      "employee,gross,tax,super,net\nAda,2000.00,300.00,240.00,1700.00\nBen,1000.00,100.00,120.00,900.00", "AUD");
    expect(errors).toEqual([]);
    let n = 0;
    const lines = payrollLines(rows, () => `l${++n}`, "AU");
    expect(lines.reduce((sum, l) => sum + l.amountMinor, 0n)).toBe(0n);
    const byAccount = new Map<string, bigint>();
    for (const l of lines) byAccount.set(l.account, (byAccount.get(l.account) ?? 0n) + l.amountMinor);
    expect(byAccount.get("2120 Withholding tax payable")).toBe(-40000n);
    expect(byAccount.get("2250 Super payable")).toBe(-36000n);
    expect(byAccount.get("1010 Bank — Main")).toBe(-260000n);
    expect(payrollSummary(rows).grossMinor).toBe(300000n);
  });
  it("rejects rows where gross is not tax plus net", () => {
    const { rows, errors } = parsePayrollCsv("Ada,2000,300,240,1600", "AUD");
    expect(rows).toEqual([]); expect(errors).toHaveLength(1);
  });
  it("payslip net is gross less tax; negative super refused", () => {
    expect(makePayslip("Ada", 200000n, 30000n, 24000n).netMinor).toBe(170000n);
    expect(() => makePayslip("Ada", 200000n, 30000n, -1n)).toThrow();
  });
});
