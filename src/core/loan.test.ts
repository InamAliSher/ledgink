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
