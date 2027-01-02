// SPDX-License-Identifier: Apache-2.0
import { capList, keyed, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import { localiseMessage, makeL, fill, matchesLocalisedText } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatList, formatNumber, formatTimestamp } from "../../core/dates";

import { useState } from "react";


import { inventoryValue, lowStockItems, type InventoryItem, stockHistory } from "../../core/inventory";

export function InventoryPanel({ items, activity, currency, locale, onAdd, onAdjust, onCount }: {
  items: InventoryItem[]; activity: { at: string; text: string }[]; currency: CurrencyCode; locale: string;
  onAdd: (sku: string, name: string, quantity: string, unitCost: string, unit: string, category: string, location: string) => void;
  onAdjust: (item: InventoryItem, delta: string) => void;
  onCount: (item: InventoryItem, counted: string) => void;
}) {
  const L = makeL(locale);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [deltas, setDeltas] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const lowStock = lowStockItems(items, 5, locale);
  const history = stockHistory(activity);
  const cappedItems = capList(items.filter((i) => matchesLocalisedText(locale, search, [i.sku, i.name, i.category ?? "", i.location ?? "", i.unit ?? ""])));
  const cappedHistory = capList(history.filter((a) => matchesLocalisedText(locale, search, [a.text])));
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Inventory")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        {L("Inventory")} <span className="font-normal text-ink-muted">{fill(L("value {amount}"), { amount: money(inventoryValue(items)) })}</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Weighted-average unit cost. Quantities support three decimals.")} {lowStock.length
          ? fill(L("Low stock: {items}"), { items: formatList(lowStock.map((i) => `${i.sku} (${formatNumber(i.quantity, locale)})`), locale, "unit") })
          : fill(L("No low-stock items at {count} or fewer."), { count: formatNumber(5, locale) })}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-xs">{L("SKU")} <input maxLength={200} aria-label={L("Item SKU")} placeholder={L("SKU")} value={sku}
          onChange={(e) => setSku(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Name")} <input maxLength={200} aria-label={L("Item name")} placeholder={L("Name")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-xs">{L("Quantity")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Item quantity")} placeholder={L("Qty")} value={quantity}
          onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-20`} /></label>
        <label className="text-xs">{L("Unit cost")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Item unit cost")} placeholder={L("Unit cost")} value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Unit")} <input maxLength={200} aria-label={L("Item unit")} placeholder={L("each, kg, litre")} value={unit}
          onChange={(e) => setUnit(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Category")} <input maxLength={200} aria-label={L("Item category")} placeholder={L("Category")} value={category}
          onChange={(e) => setCategory(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Location")} <input maxLength={200} aria-label={L("Item location")} placeholder={L("Warehouse / shelf")} value={location}
          onChange={(e) => setLocation(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!sku.trim() || !name.trim() || !quantity.trim() || !unitCost.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onAdd(sku, name, quantity, unitCost, unit, category, location); setSku(""); setName(""); setQuantity(""); setUnitCost(""); setUnit(""); setCategory(""); setLocation(""); }}>
          {L("Add item")}
        </button>
      </div>
      {(items.length > MAX_RENDERED_ROWS || history.length > MAX_RENDERED_ROWS) && <ListSearch locale={locale} label={`${L("Search")} — ${L("Inventory")}`} value={search} onChange={setSearch} />}
      <div className="mt-2 flex flex-wrap gap-x-3 border-b border-hairline pb-1 text-xs font-semibold text-ink-muted">
        <span>{L("SKU")}</span><span>{L("Item")}</span><span>{L("On hand · unit cost")}</span><span>{L("Value")}</span>
        <span className="ms-auto">{L("Adjust / count")}</span>
      </div>
      <ul className="mt-1 space-y-1 text-sm">
        {cappedItems.visible.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span>
            <span>{item.name}{item.category ? ` · ${item.category}` : ""}{item.location ? ` · ${item.location}` : ""}</span>
            <span className="text-ink-muted">{formatNumber(item.quantity, locale)}{item.unit ? ` ${item.unit}` : ""} {L("on hand")} · {money(item.unitCostMinor)} {L("each")}</span>
            <span className="money">{money(inventoryValue([item]))}</span>
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">{L("Adjust")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={fill(L("Adjust quantity {sku}"), { sku: item.sku })} placeholder={L("+5 or -3")}
                value={deltas[item.id] ?? ""}
                onChange={(e) => setDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={fill(L("Adjust stock {sku}"), { sku: item.sku })} disabled={!(deltas[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed" onClick={() => onAdjust(item, deltas[item.id] ?? "")}>
                {L("Adjust stock")}
              </button>
              <label className="text-xs">{L("Counted")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={fill(L("Counted quantity {sku}"), { sku: item.sku })} placeholder={L("Counted")}
                value={counts[item.id] ?? ""}
                onChange={(e) => setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={fill(L("Stock count {sku}"), { sku: item.sku })} disabled={!(counts[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed" onClick={() => onCount(item, counts[item.id] ?? "")}>
                {L("Stock count")}
              </button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">{L("No inventory items yet.")}</li>}
      </ul>
      <ListCapNote capped={cappedItems} locale={locale} />
      <h3 className="mt-3 text-xs font-semibold">{L("Adjustment history")}</h3>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        {keyed(cappedHistory.visible, (a) => [a.at, a.text].join(" ")).map(({ item: a, key }) => (
          <li key={key}>{formatTimestamp(a.at, locale)} · {localiseMessage(locale, a.text)}</li>
        ))}
        {history.length === 0 && <li>{L("No stock adjustments yet.")}</li>}
      </ul>
      <ListCapNote capped={cappedHistory} locale={locale} />
    </section>
  );
}

