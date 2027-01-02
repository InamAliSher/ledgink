// SPDX-License-Identifier: Apache-2.0

import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatPercent } from "../../core/dates";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";


import { marginPercent, type InventoryItem } from "../../core/inventory";



export function PriceListPanel({ items, currency, locale, onSetPrice, onInvoice }: {
  items: InventoryItem[]; currency: CurrencyCode; locale: string;
  onSetPrice: (item: InventoryItem, price: string) => void;
  onInvoice: (item: InventoryItem) => void;
}) {
  const L = makeL(locale);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label={L("Price list")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Price list")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {capList(items).visible.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">{fill(L("cost {amount}"), { amount: money(item.unitCostMinor) })}</span>
            <span>{L("price")}{" "}<span className="money">{item.salePriceMinor ? money(item.salePriceMinor) : L("not set")}</span></span>
            {marginPercent(item) !== null && <span className="text-proof-ok">{fill(L("margin {percent}"), { percent: formatPercent(marginPercent(item) ?? 0, locale) })}</span>}
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">{L("Sale price")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={fill(L("Sale price {sku}"), { sku: item.sku })} placeholder={L("Sale price")}
                value={prices[item.id] ?? ""}
                onChange={(e) => setPrices((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={fill(L("Set price {sku}"), { sku: item.sku })} className="text-xs underline" disabled={!prices[item.id]?.trim()} onClick={() => onSetPrice(item, prices[item.id] ?? "")}>{L("Set price")}</button>
              <button aria-label={fill(L("Invoice one {sku} {name}"), { sku: item.sku, name: item.name })} className="text-xs underline" disabled={!item.salePriceMinor} title={item.salePriceMinor ? undefined : L("Set a sale price first")}
                onClick={() => onInvoice(item)}>{L("Invoice one")}</button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">{L("Add inventory items first.")}</li>}
      </ul>
      <ListCapNote capped={capList(items)} locale={locale} />
    </section>
  );
}

