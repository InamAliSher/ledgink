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
