// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, matchesLocalisedText, panelTitle, makeL, localiseMessage } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate, todayIso } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";

import { useState } from "react";

import { dueRecurring, type RecurringInvoice } from "../../core/recurring";



export function RecurringPanel({ list, currency, locale, onAdd, onGenerate, onRemove }: {
  list: RecurringInvoice[]; currency: CurrencyCode; locale: string;
  onAdd: (contact: string, description: string, amount: string, intervalDays: string) => void;
  onGenerate: () => void; onRemove: (id: string) => void;
}) {
  const L = makeL(locale);
  const [contact, setContact] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [interval, setInterval] = useState("30");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const today = todayIso();
  const [search, setSearch] = useState("");
  const due = dueRecurring(list, today);
  const cappedList = capList(list.filter((r) => matchesLocalisedText(locale, search, [r.contact, r.description, r.nextDate])));
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Recurring invoices")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Recurring invoices")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{pluralText(locale, due.length, "dueToday")}{" "}{L("Generating creates drafts only. Add needs contact, amount and interval.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Contact")} <input maxLength={200} aria-label={L("Recurring contact")} placeholder={L("Contact")} value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Description")} <input maxLength={1000} aria-label={L("Recurring description")} placeholder={L("Description")} value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Amount")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Recurring amount")} placeholder={L("Amount")} value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Every days")} <input maxLength={10} inputMode="decimal" autoComplete="off" aria-label={L("Recurring interval days")} placeholder={L("Every days")} value={interval}
          onChange={(e) => setInterval(e.target.value)} className={`${inputCls} w-24`} /></label>
        <button disabled={!contact.trim() || !amount.trim() || !interval.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onAdd(contact, description, amount, interval)}>{L("Add recurring")}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" disabled={due.length === 0} title={due.length ? L("Generate due drafts") : L("Nothing due today")} onClick={onGenerate}>
          {L("Generate due drafts")}
        </button>
      </div>
      {list.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Recurring invoices")}`} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {cappedList.visible.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.contact} · {localiseMessage(locale, r.description)}</span>
            <span className="money">{money(r.amountMinor)}</span>
            <span className="text-ink-muted">{fill(L("{interval} · next {date}"), { interval: pluralText(locale, r.intervalDays, "everyDays"), date: formatDate(r.nextDate, locale) })}</span>
            <button aria-label={fill(L("Remove recurring {contact} {description}"), { contact: r.contact, description: localiseMessage(locale, r.description) })} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>{L("Remove")}</button>
          </li>
        ))}
      </ul>
      <ListCapNote capped={cappedList} locale={locale} />
    </section>
  );
}

