// SPDX-License-Identifier: Apache-2.0

import {makeL, fill } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";



import { superGuarantee } from "../../core/super";
import { parseDecimal } from "../../core/decimal";
import { formatPercent } from "../../core/dates";
import { payrollTerms } from "../../core/payroll";



export function SuperPanel({ currency, locale, country, onPost }: {
  currency: CurrencyCode; locale: string; country: string;
  onPost: (employee: string, earnings: string, rate: string) => void;
}) {
  const L = makeL(locale);
  const [employee, setEmployee] = useState("");
  const [earnings, setEarnings] = useState("");
  const [rate, setRate] = useState("12");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const term = L(payrollTerms(country).contribution);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let amount = 0n;
  try { const parsed = parseMoney(earnings || "0", currency, locale);
    amount = parsed.ok ? superGuarantee(parsed.amountMinor, parseDecimal(rate || "0", locale) ?? Number.NaN) : 0n; } catch { amount = 0n; }
  return (
    <section aria-label={fill(L("{term} calculator"), { term })} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{fill(L("{term} calculator"), { term })}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {fill(L("Default {percent} of qualifying earnings. Check the current rate and payday timing for your country; this is a calculator, not filing advice."), { percent: formatPercent(12, locale, 0) })}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Employee")} <input maxLength={200} aria-label={fill(L("{term} employee"), { term })} placeholder={L("Employee")} value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Earnings")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Qualifying earnings")} placeholder={L("Qualifying earnings")} value={earnings}
          onChange={(e) => setEarnings(e.target.value)} className={`${inputCls} w-44`} /></label>
        <label className="text-sm">{L("Rate %")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={fill(L("{term} rate percent"), { term })} placeholder={L("Rate %")} value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-24`} /></label>
        <span className="self-center text-sm">{term}{" "}<span className="money font-medium">{money(amount)}</span></span>
        <button disabled={!employee.trim() || !earnings.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(employee, earnings, rate)}>{fill(L("Post {term} payable"), { term })}</button>
      </div>
    </section>
  );
}

