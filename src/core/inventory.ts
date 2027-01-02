// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
// Inventory basics: items, quantity on hand, weighted value,
// stock adjustments that post real journals.
import type { JournalLine } from "./journal";
import { compareNames } from "./collate";

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unitCostMinor: bigint;
  salePriceMinor?: bigint | undefined;
  unit?: string | undefined;
  category?: string | undefined;
  location?: string | undefined;
}

/** Quantities carry at most three decimals (kg, litres, hours of stock). */
export function quantityMilli(quantity: number): bigint {
  if (!Number.isFinite(quantity) || Math.abs(quantity) > 9e12) {
    throw new Error("Quantity must be a number");
  }
  const milli = Math.round(quantity * 1000);
  if (Math.abs(quantity * 1000 - milli) > 1e-6) {
    throw new Error("Quantity supports at most three decimal places");
  }
  return BigInt(milli);
}
const valueFor = (quantity: number, unitCostMinor: bigint): bigint => {
  // Signed valuation: a negative quantity or cost shows as a
  // negative value, never silently flipped positive by abs().
  const milli = quantityMilli(quantity);
  const product = milli * unitCostMinor;
  return product >= 0n ? (product + 500n) / 1000n : -((-product + 500n) / 1000n);
};
function checkItem(item: InventoryItem): void {
  if (!item.sku.trim() || !Number.isFinite(item.quantity) || item.quantity < 0
    || item.unitCostMinor < 0n) {
    throw new Error("Stock item is invalid");
  }
  quantityMilli(item.quantity);
}
export function inventoryValue(items: readonly InventoryItem[]): bigint {
  return items.reduce((n, item) => n + valueFor(item.quantity, item.unitCostMinor), 0n);
}

/** Receive stock: Dr Inventory Cr GRNI clearing (bill credits AP once).
 *  Write off / use stock: Dr Cost of goods sold Cr Inventory. */
export function stockAdjustmentLines(
  item: InventoryItem, deltaQty: number, newId: () => string, accounts?: readonly Account[],
): JournalLine[] {
  checkItem(item);
  if (!Number.isFinite(deltaQty) || deltaQty === 0) {
    throw new Error("Quantity change must be non-zero");
  }
  if (item.quantity + deltaQty < 0) {
    throw new Error("Stock cannot go below zero");
  }
  const value = valueFor(Math.abs(deltaQty), item.unitCostMinor);
  if (value === 0n) throw new Error("Quantity change is worth less than one minor unit");
  if (deltaQty > 0) {
    return [
      { id: newId(), account: roleAccountLabel(accounts, "inventory", "1200 Inventory"), description: `Stock received ${item.sku} ${item.name}`, amountMinor: value },
      { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /goods received/i.test(a.name)), "liability", "2010 Goods received not invoiced"), description: `Stock received ${item.sku}`, amountMinor: -value },
    ];
  }
  return [
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /cost of goods/i.test(a.name)), "expense", "5150 Cost of goods sold"), description: `Stock used ${item.sku} ${item.name}`, amountMinor: value },
    { id: newId(), account: roleAccountLabel(accounts, "inventory", "1200 Inventory"), description: `Stock used ${item.sku}`, amountMinor: -value },
  ];
}

export function stockCountDelta(item: InventoryItem, counted: number): number {
  checkItem(item);
  if (!Number.isFinite(counted) || counted < 0) throw new Error("Counted quantity cannot be negative");
  quantityMilli(counted);
  return counted - item.quantity;
}
export function stockHistory(activity: { at: string; text: string }[]) {
  return activity.filter((a) => a.text.startsWith("Stock ")).slice(-20).reverse();
}

export function marginPercent(item: InventoryItem): number | null {
  if (!item.salePriceMinor || item.salePriceMinor <= 0n || item.unitCostMinor < 0n) return null;
  // Exact bigint ratio: converting huge minor units to Number can
  // overflow to Infinity and render a NaN margin. Round the tenth of
  // a percent half-up, matching the previous display precision.
  const sale = item.salePriceMinor;
  const numerator = (sale - item.unitCostMinor) * 2000n + sale;
  const denominator = sale * 2n;
  const tenths = numerator >= 0n
    ? numerator / denominator
    : -((-numerator + denominator - 1n) / denominator);
  return tenths < -9007199254740991n ? null : Number(tenths) / 10;
}

export function lowStockItems(items: readonly InventoryItem[], threshold = 5, locale?: string): InventoryItem[] {
  if (!Number.isFinite(threshold)) return [];
  return items.filter((item) => Number.isFinite(item.quantity) && item.quantity <= threshold)
    .sort((a, b) => (a.quantity < b.quantity ? -1 : a.quantity > b.quantity ? 1 : 0)
      || compareNames(locale)(a.sku, b.sku));
}

/** Cost of goods sold lines for selling qty units of an item. */
export function cogsLines(item: InventoryItem, qty: number, newId: () => string, accounts?: readonly Account[]): JournalLine[] {
  checkItem(item);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Sale quantity must be positive");
  quantityMilli(qty);
  if (item.quantity < qty) throw new Error(`Insufficient stock for ${item.sku}`);
  const value = qty === item.quantity ? inventoryValue([item]) : valueFor(qty, item.unitCostMinor);
  if (value === 0n) return [];
  return [
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /cost of goods/i.test(a.name)), "expense", "5150 Cost of goods sold"), description: `COGS ${item.sku} ${item.name}`, amountMinor: value },
    { id: newId(), account: roleAccountLabel(accounts, "inventory", "1200 Inventory"), description: `COGS ${item.sku}`, amountMinor: -value },
  ];
}
/** Weighted-average unit cost after receiving qty at a new unit cost. */
export function weightedAverageCost(item: InventoryItem, qty: number, unitCostMinor: bigint): bigint {
  checkItem(item);
  if (!Number.isFinite(qty) || qty < 0 || unitCostMinor < 0n) {
    throw new Error("Stock item is invalid");
  }
  const oldMilli = quantityMilli(item.quantity), newMilli = quantityMilli(qty);
  if (oldMilli + newMilli === 0n) return unitCostMinor;
  // Half-up, matching every other exact rounding in the ledger.
  const total = oldMilli * item.unitCostMinor + newMilli * unitCostMinor;
  const denom = oldMilli + newMilli;
  return (total * 2n + denom) / (denom * 2n);
}
