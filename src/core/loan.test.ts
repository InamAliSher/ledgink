// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { amortisation, loanPaymentLines } from "./loan";
describe("loan", () => {
  it("amortises to zero and payment journal balances", () => {
    const rows = amortisation(12000000n, 12, 12);
    expect(rows).toHaveLength(12);
    expect(rows[11]!.balanceMinor).toBe(0n);
    expect(rows[0]!.interestMinor).toBe(120000n);
    const lines = loanPaymentLines(rows[0]!, () => "x");
    expect(lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
});

describe("loan exactness", () => {
  it("zero rate uneven principal still sums exactly", () => {
    const rows = amortisation(100n, 0, 3);
    expect(rows.map((r) => r.principalMinor)).toEqual([33n, 33n, 34n]);
    expect(rows.at(-1)!.balanceMinor).toBe(0n);
  });
  it("principal beyond float precision amortises exactly", () => {
    const principal = 900719925474099300n;
    const rows = amortisation(principal, 12.5, 12);
    expect(rows.reduce((n, r) => n + r.principalMinor, 0n)).toBe(principal);
    expect(rows.at(-1)!.balanceMinor).toBe(0n);
    for (const row of rows) {
      expect(row.paymentMinor).toBe(row.principalMinor + row.interestMinor);
    }
  });
});

describe("loan posting border", () => {
  it("refuses unbalanced, negative and zero rows", () => {
    const row = amortisation(120000n, 12, 12)[0]!;
    expect(() => loanPaymentLines({ ...row, paymentMinor: row.paymentMinor + 1n }, () => "x")).toThrow(/does not balance/);
    expect(() => loanPaymentLines({ ...row, interestMinor: -1n, paymentMinor: row.principalMinor - 1n }, () => "x")).toThrow();
    expect(() => loanPaymentLines({ ...row, principalMinor: 0n, paymentMinor: row.interestMinor }, () => "x")).toThrow();
    expect(() => loanPaymentLines({ ...row, month: 0 }, () => "x")).toThrow();
  });
});
