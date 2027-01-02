// SPDX-License-Identifier: Apache-2.0

import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatNumber } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { amortisation, type LoanRow } from "../../core/loan";
import { parseDecimal } from "../../core/decimal";



export function LoanPanel({ currency, locale, onPostPayment }: {
  currency: CurrencyCode; locale: string;
  onPostPayment: (row: LoanRow) => void;
}) {
  const L = makeL(locale);
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");
  const [lender, setLender] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let rows: LoanRow[] = [];
  try {
    const parsedPrincipal = parseMoney(principal, currency, locale);
    if (parsedPrincipal.ok && months) rows = amortisation(parsedPrincipal.amountMinor, parseDecimal(rate || "0", locale) ?? Number.NaN, parseDecimal(months, locale) ?? Number.NaN);
  } catch { rows = []; }
  return (
    <section aria-label={L("Loan amortisation")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Loan amortisation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Lender")} <input maxLength={200} aria-label={L("Loan lender")} placeholder={L("Lender")} value={lender}
          onChange={(e) => setLender(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Principal")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Loan principal")} placeholder={L("Principal")} value={principal}
          onChange={(e) => setPrincipal(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">{L("Rate")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Loan annual rate percent")} placeholder={L("Rate % p.a.")} value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Months")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Loan months")} placeholder={L("Months")} value={months}
          onChange={(e) => setMonths(e.target.value)} className={`${inputCls} w-24`} /></label>
      </div>
      {rows.length > 0 && (
        <p className="mt-2 text-sm text-ink-muted">
          {lender.trim() ? `${lender.trim()} · ` : ""}{pluralText(locale, rows.length, "payments")}{" "}
          <span className="money">{money(rows.reduce((a, r) => a + r.paymentMinor, 0n))}</span>
          {" · "}{L("Interest")}{" "}<span className="money">{money(rows.reduce((a, r) => a + r.interestMinor, 0n))}</span>
        </p>
      )}
      <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
        {capList(rows).visible.map((r) => (
          <li key={r.month} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{fill(L("Month {month}"), { month: formatNumber(r.month, locale) })}</span>
            <span>{L("Payment")} <span className="money">{money(r.paymentMinor)}</span></span>
            <span className="text-ink-muted">{L("Interest")} <span className="money">{money(r.interestMinor)}</span></span>
            <span className="text-ink-muted">{L("Principal")} <span className="money">{money(r.principalMinor)}</span></span>
            <span>{L("Balance")} <span className="money">{money(r.balanceMinor)}</span></span>
            <button aria-label={fill(L("Post loan payment month {month}"), { month: formatNumber(r.month, locale) })} className="ms-auto text-xs underline" onClick={() => onPostPayment(r)}>{L("Post payment")}</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("Enter principal, rate and months for the schedule.")}</li>}
      </ul>
      <ListCapNote capped={capList(rows)} locale={locale} />
    </section>
  );
}

