// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parsePayrollCsv, payrollLines, payrollSummary } from "./payroll";
import { proofTotals } from "./money";

describe("payroll import", () => {
  it("validates gross = tax + net and posts balanced", () => {
    const { rows, errors } = parsePayrollCsv(
      "Employee,Gross,Tax,Super,Net\nAyesha,200000,30000,22000,170000\nBilal,150000,20000,16500,130000\nBad,100,10,0,50",
      "PKR",
    );
    expect(rows).toHaveLength(2);
    expect(errors).toHaveLength(1);
    let n = 0;
    const lines = payrollLines(rows, () => `p-${++n}`);
    expect(proofTotals(lines).balanced).toBe(true);
    expect(lines[0]?.amountMinor).toBe(35000000n);
  });
});

describe("payroll preview summary", () => {
  it("totals valid rows before posting", () => {
    const { rows } = parsePayrollCsv("Ayesha,200000,30000,22000,170000\nBilal,100000,10000,11000,90000", "PKR");
    expect(payrollSummary(rows)).toEqual({ employees: 2, grossMinor: 30000000n,
      taxMinor: 4000000n, superMinor: 3300000n, netMinor: 26000000n });
  });
});
