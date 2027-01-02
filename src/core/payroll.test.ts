// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parsePayrollCsv, payrollLines, payrollSummary, payrollTerms } from "./payroll";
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

describe("payroll terms by country", () => {
  it("PK uses provident fund, AU uses PAYG", () => {
    expect(payrollTerms("PK").contribution).toBe("provident fund");
    expect(payrollTerms("AU").tax).toBe("PAYG withholding");
    const rows = [{ employee: "A", grossMinor: 10000n, taxMinor: 1000n, superMinor: 500n, netMinor: 9000n }];
    const lines = payrollLines(rows, () => "x", "PK");
    expect(lines.some((l) => l.description.includes("provident fund"))).toBe(true);
    expect(lines.some((l) => l.description.includes("PAYG"))).toBe(false);
  });
});

describe("payroll negatives and unbalanced rows", () => {
  it("CSV rejects every negative component, valid rows still import", () => {
    const { rows, errors } = parsePayrollCsv([
      "Employee,Gross,Tax,Super,Net",
      "Ok,1000,100,50,900",
      "NegGross,-1000,-100,0,-900",
      "NegTax,1000,-100,0,1100",
      "NegSuper,1000,100,-50,900",
      "NegNet,1000,1100,0,-100",
    ].join("\n"), "PKR");
    expect(rows.map((r) => r.employee)).toEqual(["Ok"]);
    expect(errors).toHaveLength(4);
    expect(errors.every((e) => e.includes("cannot be negative"))).toBe(true);
  });
  it("payrollLines refuses negative or unbalanced rows instead of dropping lines", () => {
    const base = { employee: "A", grossMinor: 10000n, taxMinor: 1000n, superMinor: 500n, netMinor: 9000n };
    expect(() => payrollLines([{ ...base, superMinor: -1n }], () => "x")).toThrow(/cannot be negative/);
    expect(() => payrollLines([{ ...base, taxMinor: -1000n, netMinor: 11000n }], () => "x")).toThrow(/cannot be negative/);
    expect(() => payrollLines([{ ...base, netMinor: 8000n }], () => "x")).toThrow(/does not equal/);
    expect(proofTotals(payrollLines([base], () => "x")).balanced).toBe(true);
  });
});
