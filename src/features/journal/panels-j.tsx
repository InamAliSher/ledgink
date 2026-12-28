// SPDX-License-Identifier: Apache-2.0

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";


import { inventoryValue, lowStockItems, type InventoryItem, stockHistory } from "../../core/inventory";

export function InventoryPanel({ items, activity, currency, locale, onAdd, onAdjust, onCount }: {
  items: InventoryItem[]; activity: { at: string; text: string }[]; currency: CurrencyCode; locale: string;
  onAdd: (sku: string, name: string, quantity: string, unitCost: string, unit: string, category: string, location: string) => void;
  onAdjust: (item: InventoryItem, delta: string) => void;
  onCount: (item: InventoryItem, counted: string) => void;
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [deltas, setDeltas] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Inventory" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        Inventory <span className="font-normal text-ink-muted">value {money(inventoryValue(items))}</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Weighted-average unit cost. Quantities support three decimals. {lowStockItems(items).length
          ? `Low stock: ${lowStockItems(items).map((i) => `${i.sku} (${i.quantity})`).join(", ")}`
          : "No low-stock items at 5 or fewer."}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-xs">SKU <input aria-label="Item SKU" placeholder="SKU" value={sku}
          onChange={(e) => setSku(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Name <input aria-label="Item name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-xs">Quantity <input inputMode="decimal" autoComplete="off" aria-label="Item quantity" placeholder="Qty" value={quantity}
          onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-20`} /></label>
        <label className="text-xs">Unit cost <input inputMode="decimal" autoComplete="off" aria-label="Item unit cost" placeholder="Unit cost" value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Unit <input aria-label="Item unit" placeholder="each, kg, litre" value={unit}
          onChange={(e) => setUnit(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Category <input aria-label="Item category" placeholder="Category" value={category}
          onChange={(e) => setCategory(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Location <input aria-label="Item location" placeholder="Warehouse / shelf" value={location}
          onChange={(e) => setLocation(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!sku.trim() || !name.trim() || !quantity.trim() || !unitCost.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(sku, name, quantity, unitCost, unit, category, location); setSku(""); setName(""); setQuantity(""); setUnitCost(""); setUnit(""); setCategory(""); setLocation(""); }}>
          Add item
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 border-b border-hairline pb-1 text-xs font-semibold text-ink-muted">
        <span>SKU</span><span>Item</span><span>On hand · unit cost</span><span>Value</span>
        <span className="ms-auto">Adjust / count</span>
      </div>
      <ul className="mt-1 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span>
            <span>{item.name}{item.category ? ` · ${item.category}` : ""}{item.location ? ` · ${item.location}` : ""}</span>
            <span className="text-ink-muted">{item.quantity}{item.unit ? ` ${item.unit}` : ""} on hand · {money(item.unitCostMinor)} each</span>
            <span className="money">{money(inventoryValue([item]))}</span>
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">Adjust <input aria-label={`Adjust quantity ${item.sku}`} placeholder="+5 or -3"
                value={deltas[item.id] ?? ""}
                onChange={(e) => setDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`Adjust stock ${item.sku}`} disabled={!(deltas[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onAdjust(item, deltas[item.id] ?? "")}>
                Adjust stock
              </button>
              <label className="text-xs">Counted <input aria-label={`Counted quantity ${item.sku}`} placeholder="Counted"
                value={counts[item.id] ?? ""}
                onChange={(e) => setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`Stock count ${item.sku}`} disabled={!(counts[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onCount(item, counts[item.id] ?? "")}>
                Stock count
              </button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">No inventory items yet.</li>}
      </ul>
      <h3 className="mt-3 text-xs font-semibold">Adjustment history</h3>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        {stockHistory(activity).map((a, i) => (
          <li key={i}>{a.at.slice(0, 10)} · {a.text}</li>
        ))}
        {stockHistory(activity).length === 0 && <li>No stock adjustments yet.</li>}
      </ul>
    </section>
  );
}

