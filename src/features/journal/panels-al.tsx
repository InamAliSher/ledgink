// SPDX-License-Identifier: Apache-2.0
import { TrapDialog } from "../../ui/TrapDialog";

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { formatDate } from "../../core/dates";
import { agedPayables, agedReceivables, balanceSheet, profitLoss, taxSummary } from "../../core/reports";
import type { Account } from "../../core/accounts";
import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";




export function ReportPackPanel({ entries, chart, documents, pack, currency, locale }: {
  entries: PostedEntry[]; chart: Account[]; documents: Document[]; pack: CountryPack;
  currency: CurrencyCode; locale: string;
}) {
  const [open, setOpen] = useState(false);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const agedLabel = (label: string) => !ur ? label : ({
    "Current": "موجودہ", "1-30 days": "1-30 دن",
    "31-60 days": "31-60 دن", "Over 60 days": "60 دن سے زیادہ",
    "Net profit": "خالص نفع", "Retained earnings": "محفوظ آمدنی",
  } as Record<string, string>)[label] ?? label.replace(/ tax$/, " ٹیکس");
  const today = new Date().toISOString().slice(0, 10);
  const pl = profitLoss(entries, chart);
  const bs = balanceSheet(entries, chart);
  const ar = agedReceivables(documents, pack, today);
  const ap = agedPayables(documents, pack, today);
  const balances = [...accountBalances(entries).entries()].sort();
  const section = (title: string, rows: [string, bigint][]) => (
    <div className="mt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex border-t border-hairline py-1">
            <span>{agedLabel(label)}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("Nothing yet.", "ابھی کچھ نہیں۔")}</li>}
      </ul>
    </div>
  );
  return (
    <section aria-label={L("Report pack", "رپورٹ پیک")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Report pack")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Trial balance, profit and loss, balance sheet, aged receivables and payables, tax summary. One print, save as PDF.", "ٹرائل بیلنس، نفع و نقصان، بیلنس شیٹ، پرانے وصول طلب اور قابلِ ادائیگی، ٹیکس خلاصہ۔ ایک پرنٹ، PDF محفوظ کریں۔")}
      </p>
      <div className="no-print mt-2 flex gap-2">
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? L("Hide pack", "پیک چھپائیں") : L("Preview pack", "پیک دیکھیں")}</button>
        {open && (
          <button className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => window.print()}>{L("Print / save PDF", "پرنٹ / PDF محفوظ کریں")}</button>
        )}
      </div>
      {open && (
        <TrapDialog label="Report pack" onClose={() => setOpen(false)} className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{L("Ledgink report pack", "Ledgink رپورٹ پیک")}</p>
            <button className="no-print rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setOpen(false)}>{L("Close pack", "پیک بند کریں")}</button>
          </div>
          <h3 className="mt-1 text-2xl font-semibold">{ur ? `${formatDate(today, locale)} کی رپورٹس` : `Reports at ${formatDate(today, locale)}`}</h3>
          {section(L("Trial balance", "ٹرائل بیلنس"), balances)}
          {section(L("Profit and loss", "نفع و نقصان"), [
            ...pl.income.map((l): [string, bigint] => [l.account, l.amount]),
            ...pl.expenses.map((l): [string, bigint] => [l.account, -l.amount]),
            ["Net profit", pl.netProfit],
          ])}
          {section(L("Balance sheet", "بیلنس شیٹ"), [
            ...bs.assets.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.liabilities.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.equity.map((l): [string, bigint] => [l.account, l.amount]),
            ["Retained earnings", bs.retainedEarnings],
          ])}
          {section(L("Aged receivables", "پرانے وصول طلب"), [["Current", ar.current], ["1-30 days", ar.d30], ["31-60 days", ar.d60], ["Over 60 days", ar.d90plus]])}
          {section(L("Aged payables", "پرانے قابلِ ادائیگی"), [["Current", ap.current], ["1-30 days", ap.d30], ["31-60 days", ap.d60], ["Over 60 days", ap.d90plus]])}
          {section(L("Tax summary", "ٹیکس خلاصہ"), taxSummary(entries).map((r): [string, bigint] => [`${r.code} tax`, r.tax]))}
          <p className="mt-4 text-xs text-ink-muted">
            {bs.balances ? L("Balance sheet balances.", "بیلنس شیٹ متوازن ہے۔") : L("Balance sheet does not balance. Investigate.", "بیلنس شیٹ متوازن نہیں۔ جانچ کریں۔")}
            {" "}{L("Generated locally by Ledgink.", "Ledgink نے مقامی طور پر تیار کیا۔")}
          </p>
        </TrapDialog>
      )}
    </section>
  );
}

