// SPDX-License-Identifier: Apache-2.0
import { currentMonthIso, formatMonth, MIN_INPUT_MONTH, MAX_INPUT_MONTH } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";

import { fill, joinMessages, panelTitle, makeL } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { MAX_PAYROLL_IMPORT_CHARS, parsePayrollCsv, payrollSummary, payrollTerms } from "../../core/payroll";


export function PayrollPanel({ currency, locale, country, onImport }: { currency: CurrencyCode; locale: string; country: string; onImport: (text: string, period: string) => void }) {
  const L = makeL(locale);
  const [text, setText] = useState("");
  const [period, setPeriod] = useState(currentMonthIso());
  const preview = parsePayrollCsv(text, currency);
  const summary = payrollSummary(preview.rows);
  const terms = payrollTerms(country);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label={L("Payroll import")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payroll journal import")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        {L("CSV: employee, gross,")} {L(terms.tax)}, {L(terms.contribution)}, {L("net. Gross must equal tax + net; the contribution is on top.")}
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-sm">{L("Payroll CSV")} <textarea maxLength={MAX_PAYROLL_IMPORT_CHARS} aria-label={L("Payroll CSV")} rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={fill(L("Example only (header row optional):\nEmployee,Gross,Tax,{contribution},Net\nAyesha,200000,30000,22000,170000"), { contribution: terms.contribution })}
          className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <label className="text-sm">{L("Pay period")}
          <input type="month" min={MIN_INPUT_MONTH} max={MAX_INPUT_MONTH} lang={locale} aria-label={L("Pay period")} value={period} onChange={(e) => setPeriod(e.target.value)}
            className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
        </label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          disabled={!preview.rows.length || !period}
          onClick={() => { onImport(text, period); setText(""); }}>{L("Post payroll journal")}</button>
      </div>
      {text.trim() && (
        <p className="mt-2 text-sm" role="status">
          {fill(L("Preview {when}: {employees} · gross {gross} · {taxLabel} {tax} · {contributionLabel} {contribution} · net {net}"), { when: formatMonth(period, locale), employees: pluralText(locale, summary.employees, "employeesCount"), gross: money(summary.grossMinor), taxLabel: L(terms.tax), tax: money(summary.taxMinor), contributionLabel: L(terms.contribution), contribution: money(summary.superMinor), net: money(summary.netMinor) })}
          {preview.errors.length ? ` · ${joinMessages(locale, preview.errors)}` : ""}
        </p>
      )}
    </section>
  );
}

