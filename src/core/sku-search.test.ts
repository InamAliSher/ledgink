// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { searchSku } from "./sku-search";
describe("sku search", () => {
  it("exact barcode match wins, else contains", () => {
    const items = [
      { id: "1", sku: "8901234567890", name: "Widget", quantity: 5, unitCostMinor: 100n },
      { id: "2", sku: "890123", name: "Widget mini", quantity: 2, unitCostMinor: 50n },
    ];
    expect(searchSku(items, "8901234567890")).toHaveLength(1);
    expect(searchSku(items, "widget")).toHaveLength(2);
    expect(searchSku(items, "")).toHaveLength(2);
  });
});
