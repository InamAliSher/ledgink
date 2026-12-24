// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { inventoryValue, stockAdjustmentLines, type InventoryItem } from "./inventory";
import { proofTotals } from "./money";

const item: InventoryItem = {
  id: "i1", sku: "WIDGET", name: "Widget", quantity: 10, unitCostMinor: 50000n,
};
let n = 0;
const id = () => `s-${++n}`;

describe("inventory", () => {
  it("values stock and posts balanced adjustments", () => {
    expect(inventoryValue([item])).toBe(500000n);
    const receive = stockAdjustmentLines(item, 5, id);
    expect(proofTotals(receive).balanced).toBe(true);
    expect(receive[0]?.amountMinor).toBe(250000n);
    const use = stockAdjustmentLines(item, -3, id);
    expect(use[0]?.account).toContain("Cost of goods");
    expect(() => stockAdjustmentLines(item, -11, id)).toThrow(/below zero/);
    expect(() => stockAdjustmentLines(item, 0, id)).toThrow();
  });
});
