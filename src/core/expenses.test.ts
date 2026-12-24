// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { expenseClaimLines, reimbursementLines } from "./expenses";
describe("expense claims", () => {
  it("claim and reimbursement balance", () => {
    const claim = expenseClaimLines("Ali", "Taxi", 500000n, "5700 Travel and mileage", () => "x");
    expect(claim.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
    expect(reimbursementLines("Ali", 500000n, () => "x").reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
    expect(() => expenseClaimLines("", "x", 1n, "5000 Rent", () => "x")).toThrow();
  });
});
