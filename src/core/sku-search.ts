// SPDX-License-Identifier: Apache-2.0
import type { InventoryItem } from "./inventory";
export function searchSku(items: InventoryItem[], query: string): InventoryItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const exact = items.filter((i) => i.sku.toLowerCase() === q);
  if (exact.length) return exact;
  return items.filter((i) =>
    i.sku.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));
}
