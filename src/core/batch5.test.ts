// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  agedDrill, budgetChart, depreciationSchedule, loanChart, OPENING_WIZARD,
  projectProfit, reconciliationReport, taxDrill, YEAR_END_WIZARD,
} from "./batch5";

describe("batch5", () => {
  it("reports", () => {
    expect(reconciliationReport(100n, 100n, 0).reconciled).toBe(true);
    expect(agedDrill([{ contact: "A", days: 90, amountMinor: 1n }])[0]?.bucket).toBe("60+");
    expect(budgetChart(100n, 120n).varianceMinor).toBe(20n);
    expect(projectProfit(100n, 60n).marginPercent).toBe(40);
  });
  it("schedules wizards tax", () => {
    expect(depreciationSchedule(1200n, 12)).toHaveLength(12);
    expect(loanChart(1200n, 12)[11]?.balanceMinor).toBe(0n);
    expect(taxDrill([{ code: "GST", taxMinor: 1n }], "GST")).toHaveLength(1);
    expect(YEAR_END_WIZARD).toContain("Lock period");
    expect(OPENING_WIZARD.length).toBeGreaterThan(3);
  });
});
