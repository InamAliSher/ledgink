// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { docTotal, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { marginPercent, type InventoryItem } from "../../core/inventory";


export function ChartImportPanel({ onImport }: { onImport: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <section aria-label="Chart import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import chart of accounts")}</h2>
      <p className="mt-1 text-sm text-ink-muted">CSV rows: code, name, optional role. Existing codes are skipped, never overwritten.</p>
      <label className="mt-2 block text-sm">Chart CSV <textarea aria-label="Chart CSV" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Example: 6100,Marketing,expense"}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button title={!text.trim() ? "Enter text first" : undefined} disabled={!text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onImport(text)}>Import accounts</button>
    </section>
  );
}

export function DemoSeedPanel({ hasEntries, onSeed }: {
  hasEntries: boolean; onSeed: () => void;
}) {
  return (
    <section aria-label="Demo data" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Demo data")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        One click adds demo contacts, items, bank lines, an invoice, a bill and five posted entries.
        {hasEntries ? " Your books already have entries, so seeding is disabled to protect them. Add a new company first for a clean demo." : ""}
      </p>
      <button disabled={hasEntries}
        className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        onClick={onSeed}>Load demo data</button>
    </section>
  );
}

export function ExpenseClaimsPanel({ chart, onClaim, onReimburse }: {
  chart: { code: string; name: string }[];
  onClaim: (employee: string, description: string, amount: string, account: string) => void;
  onReimburse: (employee: string, amount: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("5700 Travel and mileage");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Expense claims" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Expense claims")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Claim posts expense against Employee reimbursements. Reimburse pays it from bank.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label="Claim employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Description <input aria-label="Claim description" placeholder="Description" value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Amount <input inputMode="decimal" autoComplete="off" aria-label="Claim amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} /></label>
        <AriaSelect label="Claim account" value={account}
          onChange={setAccount}
          options={chart.filter((a) => a.code.startsWith("5")).map((a) =>
            ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))} />
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => onClaim(employee, description, amount, account)}>Post claim</button>
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50"
          onClick={() => onReimburse(employee, amount)}>Reimburse</button>
      </div>
    </section>
  );
}

export function MileagePanel({ onPost }: {
  onPost: (employee: string, trip: string, km: string, rate: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [trip, setTrip] = useState("");
  const [km, setKm] = useState("");
  const [rate, setRate] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Mileage log" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Mileage log")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Kilometres at your rate per km, posted as travel owed to the employee.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label="Mileage employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Trip <input aria-label="Mileage trip" placeholder="Trip purpose" value={trip}
          onChange={(e) => setTrip(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Km <input inputMode="decimal" autoComplete="off" aria-label="Mileage kilometres" placeholder="Km" value={km}
          onChange={(e) => setKm(e.target.value)} className={`${inputCls} w-24`} /></label>
        <label className="text-sm">Rate <input inputMode="decimal" autoComplete="off" aria-label="Mileage rate per km" placeholder="Rate per km" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button disabled={!employee.trim() || !km.trim() || !rate.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => onPost(employee, trip, km, rate)}>Post mileage</button>
      </div>
    </section>
  );
}

export function ReceivingPanel({ documents, pack, currency, locale, onReceive }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  onReceive: (doc: Document) => void;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const pos = documents.filter((d) => d.kind === "po");
  return (
    <section aria-label="Purchase order receiving" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Purchase order receiving")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Receiving posts inventory against accounts payable and converts the order to a bill draft.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {pos.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docTotal(d, pack))}</span>
            <button aria-label={`Receive goods ${d.number}`} className="ms-auto text-xs underline" onClick={() => onReceive(d)}>Receive goods</button>
          </li>
        ))}
        {pos.length === 0 && <li className="text-ink-muted">No purchase orders yet. Add one above with a contact and amount.</li>}
      </ul>
    </section>
  );
}

export function PriceListPanel({ items, currency, locale, onSetPrice, onInvoice }: {
  items: InventoryItem[]; currency: CurrencyCode; locale: string;
  onSetPrice: (item: InventoryItem, price: string) => void;
  onInvoice: (item: InventoryItem) => void;
}) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label="Price list" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Price list")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">cost{" "}<span className="money">{money(item.unitCostMinor)}</span></span>
            <span>price{" "}<span className="money">{item.salePriceMinor ? money(item.salePriceMinor) : "not set"}</span></span>
            {marginPercent(item) !== null && <span className="text-proof-ok">margin {marginPercent(item)}%</span>}
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">Sale price <input inputMode="decimal" autoComplete="off" aria-label={`Sale price ${item.sku}`} placeholder="Sale price"
                value={prices[item.id] ?? ""}
                onChange={(e) => setPrices((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`Set price ${item.sku}`} className="text-xs underline" disabled={!prices[item.id]?.trim()} onClick={() => onSetPrice(item, prices[item.id] ?? "")}>Set price</button>
              <button aria-label={`Invoice one ${item.sku} ${item.name}`} className="text-xs underline" disabled={!item.salePriceMinor} title={item.salePriceMinor ? undefined : "Set a sale price first"}
                onClick={() => onInvoice(item)}>Invoice one</button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">Add inventory items first.</li>}
      </ul>
    </section>
  );
}

