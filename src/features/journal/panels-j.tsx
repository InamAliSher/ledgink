// SPDX-License-Identifier: Apache-2.0

import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate } from "../../core/dates";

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
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Inventory", "انوینٹری")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        {L("Inventory", "انوینٹری")} <span className="font-normal text-ink-muted">{L("value", "قدر")} {money(inventoryValue(items))}</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Weighted-average unit cost. Quantities support three decimals.", "وزنی اوسط یونٹ لاگت۔ مقدار میں تین اعشاریے چلتے ہیں۔")} {lowStockItems(items).length
          ? `${L("Low stock", "کم اسٹاک")}: ${lowStockItems(items).map((i) => `${i.sku} (${i.quantity})`).join(", ")}`
          : L("No low-stock items at 5 or fewer.", "5 یا کم پر کوئی کم اسٹاک آئٹم نہیں۔")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-xs">{L("SKU", "SKU")} <input aria-label={L("Item SKU", "آئٹم SKU")} placeholder={L("SKU", "SKU")} value={sku}
          onChange={(e) => setSku(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Name", "نام")} <input aria-label={L("Item name", "آئٹم کا نام")} placeholder={L("Name", "نام")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-xs">{L("Quantity", "مقدار")} <input inputMode="decimal" autoComplete="off" aria-label={L("Item quantity", "آئٹم کی مقدار")} placeholder={L("Qty", "مقدار")} value={quantity}
          onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-20`} /></label>
        <label className="text-xs">{L("Unit cost", "یونٹ لاگت")} <input inputMode="decimal" autoComplete="off" aria-label={L("Item unit cost", "آئٹم یونٹ لاگت")} placeholder={L("Unit cost", "یونٹ لاگت")} value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Unit", "یونٹ")} <input aria-label={L("Item unit", "آئٹم یونٹ")} placeholder={L("each, kg, litre", "عدد، کلو، لیٹر")} value={unit}
          onChange={(e) => setUnit(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Category", "زمرہ")} <input aria-label={L("Item category", "آئٹم زمرہ")} placeholder={L("Category", "زمرہ")} value={category}
          onChange={(e) => setCategory(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">{L("Location", "جگہ")} <input aria-label={L("Item location", "آئٹم کی جگہ")} placeholder={L("Warehouse / shelf", "گودام / شیلف")} value={location}
          onChange={(e) => setLocation(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!sku.trim() || !name.trim() || !quantity.trim() || !unitCost.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(sku, name, quantity, unitCost, unit, category, location); setSku(""); setName(""); setQuantity(""); setUnitCost(""); setUnit(""); setCategory(""); setLocation(""); }}>
          {L("Add item", "آئٹم شامل کریں")}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 border-b border-hairline pb-1 text-xs font-semibold text-ink-muted">
        <span>SKU</span><span>{L("Item", "آئٹم")}</span><span>{L("On hand · unit cost", "موجود · یونٹ لاگت")}</span><span>{L("Value", "قدر")}</span>
        <span className="ms-auto">{L("Adjust / count", "ایڈجسٹ / گنتی")}</span>
      </div>
      <ul className="mt-1 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span>
            <span>{item.name}{item.category ? ` · ${item.category}` : ""}{item.location ? ` · ${item.location}` : ""}</span>
            <span className="text-ink-muted">{item.quantity}{item.unit ? ` ${item.unit}` : ""} {L("on hand", "موجود")} · {money(item.unitCostMinor)} {L("each", "فی عدد")}</span>
            <span className="money">{money(inventoryValue([item]))}</span>
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">{L("Adjust", "ایڈجسٹ")} <input aria-label={`${L("Adjust quantity", "مقدار ایڈجسٹ کریں")} ${item.sku}`} placeholder={L("+5 or -3", "+5 یا -3")}
                value={deltas[item.id] ?? ""}
                onChange={(e) => setDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`${L("Adjust stock", "اسٹاک ایڈجسٹ کریں")} ${item.sku}`} disabled={!(deltas[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onAdjust(item, deltas[item.id] ?? "")}>
                {L("Adjust stock", "اسٹاک ایڈجسٹ کریں")}
              </button>
              <label className="text-xs">{L("Counted", "گنتی")} <input aria-label={`${L("Counted quantity", "گنتی شدہ مقدار")} ${item.sku}`} placeholder={L("Counted", "گنتی")}
                value={counts[item.id] ?? ""}
                onChange={(e) => setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`${L("Stock count", "اسٹاک گنتی")} ${item.sku}`} disabled={!(counts[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onCount(item, counts[item.id] ?? "")}>
                {L("Stock count", "اسٹاک گنتی")}
              </button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">{L("No inventory items yet.", "ابھی کوئی انوینٹری آئٹم نہیں۔")}</li>}
      </ul>
      <h3 className="mt-3 text-xs font-semibold">{L("Adjustment history", "ایڈجسٹمنٹ تاریخ")}</h3>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        {stockHistory(activity).map((a, i) => (
          <li key={i}>{formatDate(a.at.slice(0, 10), locale)} · {a.text}</li>
        ))}
        {stockHistory(activity).length === 0 && <li>{L("No stock adjustments yet.", "ابھی کوئی اسٹاک ایڈجسٹمنٹ نہیں۔")}</li>}
      </ul>
    </section>
  );
}

