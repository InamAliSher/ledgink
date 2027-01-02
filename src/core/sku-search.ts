// SPDX-License-Identifier: Apache-2.0
import type { InventoryItem } from "./inventory";
import { foldText, includesFolded } from "./text-fold";
export function searchSku(items: InventoryItem[], query: string): InventoryItem[] {
  const q = foldText(query);
  if (!q) return items;
  const exact = items.filter((i) => foldText(i.sku) === q);
  if (exact.length) return exact;
  return items.filter((i) => includesFolded(i.sku, query) || includesFolded(i.name, query));
}
