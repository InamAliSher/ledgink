// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { budgetRows } from "./budgets";
describe("budgets", () => {
  it("variance is budget minus actual for the month", () => {
    const entries = [{ date: "2026-12-05", lines: [{ account: "5000 Rent", amountMinor: 8500000n }] }] as never[];
    const rows = budgetRows([{ id: "1", account: "5000 Rent", month: "2026-12", amountMinor: 9000000n }], entries);
    expect(rows[0]!.actualMinor).toBe(8500000n);
    expect(rows[0]!.varianceMinor).toBe(500000n);
  });
});

import { isValidBudget } from "./budgets";
describe("budget border", () => {
  it("real month and positive amount only", () => {
    const base = { id: "1", account: "5000 Rent", month: "2026-12", amountMinor: 100n };
    expect(isValidBudget(base)).toBe(true);
    expect(isValidBudget({ ...base, month: "2026-13" })).toBe(false);
    expect(isValidBudget({ ...base, month: "2026-00" })).toBe(false);
    expect(isValidBudget({ ...base, month: "2026-1" })).toBe(false);
    expect(isValidBudget({ ...base, amountMinor: 0n })).toBe(false);
    expect(isValidBudget({ ...base, amountMinor: -100n })).toBe(false);
    expect(isValidBudget({ ...base, account: " " })).toBe(false);
  });
});
