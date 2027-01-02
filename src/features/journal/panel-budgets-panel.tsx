// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import {panelTitle, makeL, fill, matchesLocalisedText } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { budgetRows, type Budget } from "../../core/budgets";



export function BudgetsPanel({ budgets, entries, chart, currency, locale, onAdd, onRemove }: {
  budgets: Budget[]; entries: PostedEntry[]; chart: { code: string; name: string }[];
  currency: CurrencyCode; locale: string;
  onAdd: (account: string, month: string, amount: string) => void;
  onRemove: (id: string) => void;
}) {
  const L = makeL(locale);
  const [account, setAccount] = useState("");
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const [search, setSearch] = useState("");
  const rows = budgetRows(budgets, entries);
  const cappedRows = capList(rows.filter((r) => matchesLocalisedText(locale, search, [r.account, r.month])));
  return (
    <section aria-label={L("Budgets")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Budgets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <AriaSelect locale={locale} label={L("Budget account")} value={account || "none"}
          onChange={(value) => setAccount(value === "none" ? "" : value)}
          options={[{ value: "none", label: L("Account") },
            ...chart.map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
        <label className="text-sm">{L("Month")} <input maxLength={7} aria-label={L("Budget month")} placeholder="2026-12" value={month}
          onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Amount")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Budget amount")} placeholder={L("Amount")} value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!account || !month.trim() || !amount.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onAdd(account, month, amount); setAmount(""); }}>{L("Add budget")}</button>
      </div>
      {rows.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Budgets")}`} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {cappedRows.visible.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.account} · {r.month}</span>
            <span className="text-ink-muted">{fill(L("budget {amount}"), { amount: money(r.amountMinor) })}</span>
            <span>{fill(L("actual {amount}"), { amount: money(r.actualMinor) })}</span>
            <span className={r.varianceMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              variance{" "}<span className="money">{money(r.varianceMinor)}</span></span>
            <button aria-label={fill(L("Remove budget {account} {month}"), { account: r.account, month: r.month })} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>{L("Remove")}</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("No budgets yet.")}</li>}
      </ul>
      <ListCapNote capped={cappedRows} locale={locale} />
    </section>
  );
}

