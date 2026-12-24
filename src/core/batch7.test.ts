// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  approveExpense, approveTimesheet, fulfilment, leaveBalance,
  payslipPrint, stocktake,
} from "./batch7";

describe("batch7", () => {
  it("stock and fulfilment", () => {
    expect(stocktake(10, 8, 100n).varianceMinor).toBe(-200n);
    expect(fulfilment(10, 10).complete).toBe(true);
    expect(fulfilment(10, 4).remaining).toBe(6);
  });
  it("approvals leave payslip", () => {
    expect(approveExpense("pending", "approved")).toBe("approved");
    expect(approveExpense("approved", "rejected")).toBe("approved");
    expect(approveTimesheet(8, "approved").billable).toBe(true);
    expect(leaveBalance(20, 25).overdrawn).toBe(true);
    expect(payslipPrint("A", 100n, 80n)).toContain("Payslip A");
  });
});
