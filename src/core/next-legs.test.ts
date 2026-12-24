// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  customReport, fifoValuation, payrollStarter, recurringDrafts,
  TAX_STARTERS, validateUbl, virtualWindow,
} from "./next-legs";

describe("next legs", () => {
  it("report fifo payroll", () => {
    expect(customReport([{ account: "4000 Sales", amountMinor: 5n }], "4").totalMinor).toBe(5n);
    expect(fifoValuation([{ qty: 2, unitCostMinor: 100n }, { qty: 2, unitCostMinor: 200n }], 3)
      .costMinor).toBe(400n);
    expect(payrollStarter("AU", 10000n).superMinor).toBe(1200n);
    expect(payrollStarter("PK", 10000n).note).toContain("starter");
  });
  it("tax ubl virtual recurring", () => {
    expect(Object.keys(TAX_STARTERS)).toEqual(["IN", "GB", "NZ", "US", "CA"]);
    expect(validateUbl("<Invoice><ID>1</ID><PayableAmount>1</PayableAmount></Invoice>").valid).toBe(true);
    expect(validateUbl("<x/>").valid).toBe(false);
    expect(virtualWindow([1, 2, 3], 1, 1)).toEqual([2]);
    expect(recurringDrafts("Rent", 3)).toHaveLength(3);
  });
});
