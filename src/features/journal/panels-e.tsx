// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { amortisation, type LoanRow } from "../../core/loan";


export function TimesheetPanel({ onCreate }: {
  onCreate: (contact: string, text: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [text, setText] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Timesheet to invoice" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Timesheet to invoice")}</h2>
      <p className="mt-1 text-sm text-ink-muted">One row per task: description, hours, hourly rate.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Contact <input aria-label="Timesheet contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
      </div>
      <label className="mt-2 block text-sm">Rows <textarea aria-label="Timesheet rows" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Example: Bookkeeping,7.5,2000"}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button disabled={!contact.trim() || !text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        onClick={() => onCreate(contact, text)}>Create invoice draft</button>
    </section>
  );
}

export function LoanPanel({ currency, locale, onPostPayment }: {
  currency: CurrencyCode; locale: string;
  onPostPayment: (row: LoanRow) => void;
}) {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");
  const [lender, setLender] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let rows: LoanRow[] = [];
  try {
    const parsedPrincipal = parseMoney(principal, currency);
    if (parsedPrincipal.ok && months) rows = amortisation(parsedPrincipal.amountMinor, Number(rate || 0), Number(months));
  } catch { rows = []; }
  return (
    <section aria-label="Loan amortisation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Loan amortisation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Lender <input aria-label="Loan lender" placeholder="Lender" value={lender}
          onChange={(e) => setLender(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Principal <input inputMode="decimal" autoComplete="off" aria-label="Loan principal" placeholder="Principal" value={principal}
          onChange={(e) => setPrincipal(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">Rate <input inputMode="decimal" autoComplete="off" aria-label="Loan annual rate percent" placeholder="Rate % p.a." value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Months <input inputMode="decimal" autoComplete="off" aria-label="Loan months" placeholder="Months" value={months}
          onChange={(e) => setMonths(e.target.value)} className={`${inputCls} w-24`} /></label>
      </div>
      {rows.length > 0 && (
        <p className="mt-2 text-sm text-ink-muted">
          {lender.trim() ? `${lender.trim()} · ` : ""}{rows.length} payments · total{" "}
          <span className="money">{money(rows.reduce((a, r) => a + r.paymentMinor, 0n))}</span>
          {" · interest "}<span className="money">{money(rows.reduce((a, r) => a + r.interestMinor, 0n))}</span>
        </p>
      )}
      <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
        {rows.map((r) => (
          <li key={r.month} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>Month {r.month}</span>
            <span>payment <span className="money">{money(r.paymentMinor)}</span></span>
            <span className="text-ink-muted">interest <span className="money">{money(r.interestMinor)}</span></span>
            <span className="text-ink-muted">principal <span className="money">{money(r.principalMinor)}</span></span>
            <span>balance <span className="money">{money(r.balanceMinor)}</span></span>
            <button aria-label={`Post loan payment month ${r.month}`} className="ms-auto text-xs underline" onClick={() => onPostPayment(r)}>Post payment</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Enter principal, rate and months for the schedule.</li>}
      </ul>
    </section>
  );
}

