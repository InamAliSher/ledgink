// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { inventoryValue, lowStockItems, stockAdjustmentLines, type InventoryItem } from "./inventory";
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

import { stockCountDelta, stockHistory } from "./inventory";
describe("stock count", () => {
  it("delta from counted quantity and history filter", () => {
    const item = { id: "1", sku: "A", name: "A", quantity: 10, unitCostMinor: 100n };
    expect(stockCountDelta(item, 7)).toBe(-3);
    expect(() => stockCountDelta(item, -1)).toThrow();
    expect(stockHistory([{ at: "t", text: "Stock -3 A, entry #2" }, { at: "t", text: "Other" }])).toHaveLength(1);
  });
});

import { marginPercent } from "./inventory";
describe("price list", () => {
  it("margin percent", () => {
    expect(marginPercent({ id: "1", sku: "A", name: "A", quantity: 1,
      unitCostMinor: 6000n, salePriceMinor: 10000n })).toBe(40);
    expect(marginPercent({ id: "1", sku: "A", name: "A", quantity: 1, unitCostMinor: 6000n })).toBeNull();
  });
});

describe("fractional inventory", () => {
  it("values and adjusts milliunit quantities exactly", () => {
    const flour = { ...item, quantity: 2.5, unitCostMinor: 333n };
    expect(inventoryValue([flour])).toBe(833n);
    expect(stockAdjustmentLines(flour, -0.125, id)[0]?.amountMinor).toBe(42n);
    expect(() => stockAdjustmentLines(flour, 0.0001, id)).toThrow(/three decimal/);
  });
});

describe("low stock", () => {
  it("sorts low items by quantity", () => {
    const items = [
      { id: "1", sku: "B", name: "B", quantity: 3, unitCostMinor: 100n },
      { id: "2", sku: "A", name: "A", quantity: 10, unitCostMinor: 100n },
      { id: "3", sku: "C", name: "C", quantity: 1.5, unitCostMinor: 100n },
    ];
    expect(lowStockItems(items).map((i) => i.sku)).toEqual(["C", "B"]);
  });
});

import { cogsLines, weightedAverageCost } from "./inventory";
describe("inventory posting border", () => {
  it("signed valuation, negative cost refused, weighted average half-up", () => {
    expect(inventoryValue([{ ...item, quantity: -2 }])).toBe(-100000n);
    expect(inventoryValue([{ ...item, unitCostMinor: -50000n }])).toBe(-500000n);
    expect(() => stockAdjustmentLines({ ...item, unitCostMinor: -1n }, 1, id)).toThrow(/invalid/);
    expect(() => stockAdjustmentLines({ ...item, quantity: Number.NaN }, 1, id)).toThrow(/invalid/);
    expect(() => cogsLines(item, Number.NaN, id)).toThrow();
    expect(() => cogsLines({ ...item, unitCostMinor: -1n }, 1, id)).toThrow(/invalid/);
    // (1*100 + 1*101)/2 = 100.5 rounds half-up to 101, never truncates.
    expect(weightedAverageCost({ ...item, quantity: 1, unitCostMinor: 100n }, 1, 101n)).toBe(101n);
    expect(() => weightedAverageCost(item, -1, 100n)).toThrow(/invalid/);
    expect(() => weightedAverageCost(item, 1, -100n)).toThrow(/invalid/);
  });
});

describe("margin and low stock with extreme values", () => {
  it("margin stays exact beyond Number range, never NaN", () => {
    const huge = 10n ** 400n;
    expect(marginPercent({ ...item, unitCostMinor: huge * 3n / 5n, salePriceMinor: huge })).toBe(40);
    expect(marginPercent({ ...item, unitCostMinor: huge, salePriceMinor: huge })).toBe(0);
    expect(marginPercent({ ...item, unitCostMinor: 10001n, salePriceMinor: 10000n })).toBe(0);
    expect(marginPercent({ ...item, unitCostMinor: huge, salePriceMinor: 1n })).toBeNull();
  });
  it("low stock ignores non-finite quantities and thresholds", () => {
    const items = [
      { ...item, id: "1", sku: "NAN", quantity: Number.NaN },
      { ...item, id: "2", sku: "INF", quantity: Number.POSITIVE_INFINITY },
      { ...item, id: "3", sku: "LOW", quantity: 2 },
      { ...item, id: "4", sku: "NEG", quantity: -1 },
    ];
    expect(lowStockItems(items).map((i) => i.sku)).toEqual(["NEG", "LOW"]);
    expect(lowStockItems(items, Number.NaN)).toEqual([]);
    expect(lowStockItems(items, Number.POSITIVE_INFINITY)).toEqual([]);
    expect(() => inventoryValue([{ ...item, quantity: 1e308 }])).toThrow(/must be a number/);
  });
});
