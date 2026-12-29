// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { parsePayrollCsv, payrollSummary, payrollTerms } from "../../core/payroll";


export function PayrollPanel({ currency, locale, country, onImport }: { currency: CurrencyCode; locale: string; country: string; onImport: (text: string, period: string) => void }) {
  const [text, setText] = useState("");
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const preview = parsePayrollCsv(text, currency);
  const summary = payrollSummary(preview.rows);
  const terms = payrollTerms(country);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label="Payroll import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payroll journal import")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        CSV: employee, gross, {terms.tax}, {terms.contribution}, net. Gross must equal tax + net; the contribution is on top.
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-sm">Payroll CSV <textarea aria-label="Payroll CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Employee,Gross,Tax,${terms.contribution},Net\nAyesha,200000,30000,22000,170000`}
          className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <label className="text-sm">Pay period
          <input type="month" aria-label="Pay period" value={period} onChange={(e) => setPeriod(e.target.value)}
            className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
        </label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          disabled={!preview.rows.length || !period}
          onClick={() => { onImport(text, period); setText(""); }}>Post payroll journal</button>
      </div>
      {text.trim() && (
        <p className="mt-2 text-sm" role="status">
          Preview {period}: {summary.employees} employees · gross {money(summary.grossMinor)} ·
          {terms.tax} {money(summary.taxMinor)} · {terms.contribution} {money(summary.superMinor)} · net {money(summary.netMinor)}
          {preview.errors.length ? ` · ${preview.errors.join("; ")}` : ""}
        </p>
      )}
    </section>
  );
}

