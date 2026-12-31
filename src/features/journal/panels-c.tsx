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
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  return (
    <section aria-label={L("Payroll import", "پے رول درآمد")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payroll journal import")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        {L("CSV: employee, gross,", "CSV: ملازم، مجموعی،")} {terms.tax}, {terms.contribution}, {L("net. Gross must equal tax + net; the contribution is on top.", "خالص۔ مجموعی = ٹیکس + خالص ہونا چاہیے؛ شراکت اس کے اوپر ہے۔")}
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-sm">{L("Payroll CSV", "پے رول CSV")} <textarea aria-label={L("Payroll CSV", "پے رول CSV")} rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Employee,Gross,Tax,${terms.contribution},Net\nAyesha,200000,30000,22000,170000`}
          className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <label className="text-sm">{L("Pay period", "تنخواہ کی مدت")}
          <input type="month" aria-label={L("Pay period", "تنخواہ کی مدت")} value={period} onChange={(e) => setPeriod(e.target.value)}
            className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
        </label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          disabled={!preview.rows.length || !period}
          onClick={() => { onImport(text, period); setText(""); }}>{L("Post payroll journal", "پے رول جرنل پوسٹ کریں")}</button>
      </div>
      {text.trim() && (
        <p className="mt-2 text-sm" role="status">
          {L("Preview", "پیش منظر")} {period}: {summary.employees} {L("employees", "ملازمین")} · {L("gross", "مجموعی")} {money(summary.grossMinor)} ·
          {terms.tax} {money(summary.taxMinor)} · {terms.contribution} {money(summary.superMinor)} · {L("net", "خالص")} {money(summary.netMinor)}
          {preview.errors.length ? ` · ${preview.errors.join("; ")}` : ""}
        </p>
      )}
    </section>
  );
}

