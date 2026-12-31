// SPDX-License-Identifier: Apache-2.0
import { TrapDialog } from "../../ui/TrapDialog";
import { panelTitle, makeL } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";
import { useState } from "react";

import { accountLedger, agedPayables, agedReceivables, balanceSheet, profitLoss, reportCsv, taxSummary, type ReportLine } from "../../core/reports";
import { closeChecklist, closeReady } from "../../core/close-checklist";
import type { BankLine } from "../../core/bank";
import type { Account } from "../../core/accounts";
import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import type { InventoryItem } from "../../core/inventory";

import { accountBalances as balancesOf } from "../../core/ledger";
import { formatDate } from "../../core/dates";


function ReportRows({ lines, currency, locale }: {
  lines: ReportLine[]; currency: CurrencyCode; locale: string;
}) {
  const ur = locale === "ur-PK";
  return (
    <ul className="mt-1 space-y-1 text-sm">
      {lines.map((l) => (
        <li key={l.account} className="flex items-center gap-3">
          <span>{l.account}</span>
          <span className="money ms-auto">{formatMoney(l.amount, currency, locale)}</span>
        </li>
      ))}
      {lines.length === 0 && <li className="text-ink-muted">{ur ? "کوئی نہیں" : "None"}</li>}
    </ul>
  );
}

export function Reports({ entries, chart, currency, locale, documents, bankLines, pack, today, lockDate, onLockPeriod, items = [] }: {
  entries: PostedEntry[]; chart: Account[]; currency: CurrencyCode; locale: string;
  documents: Document[]; bankLines: BankLine[]; pack: CountryPack; today: string;
  lockDate: string | null; onLockPeriod: () => void; items?: InventoryItem[];
}) {
  const [ledgerAccount, setLedgerAccount] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  if (!entries.length) return null;
  const invalidRange = Boolean(from && to && from > to);
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const pl = profitLoss(entries, chart, from, to);
  const bs = balanceSheet(entries, chart, to);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const checkLabel = (label: string) => !ur ? label : ({
    "Trial balance ties out": "ٹرائل بیلنس ملتا ہے",
    "Draft documents reviewed": "مسودہ دستاویزات دیکھیں",
    "Bank lines matched": "بینک لائنز مل گئیں",
    "Overdue documents followed up": "زائد المیعاد دستاویزات کی پیروی",
    "Tax payable reviewed": "قابلِ ادائیگی ٹیکس دیکھا",
    "Control accounts tie to subledgers": "کنٹرول کھاتے ذیلی کھاتوں سے ملتے ہیں",
  } as Record<string, string>)[label] ?? label;
  const checkDetail = (detail: string) => !ur ? detail : detail
    .replace(/^Debits equal credits$/, "ڈیبٹ اور کریڈٹ برابر ہیں")
    .replace(/^Out of balance$/, "بیلنس سے باہر")
    .replace(/^(\d+) drafts remain$/, "$1 مسودے باقی ہیں")
    .replace(/^No drafts$/, "کوئی مسودہ نہیں")
    .replace(/^(\d+) unmatched$/, "$1 غیر ملے")
    .replace(/^All matched or none imported$/, "سب مل گئے یا کوئی درآمد نہیں")
    .replace(/^(\d+) overdue$/, "$1 زائد المیعاد")
    .replace(/^None overdue$/, "کوئی زائد المیعاد نہیں")
    .replace(/^Tax payable balance remains$/, "قابلِ ادائیگی ٹیکس بیلنس باقی ہے")
    .replace(/^No tax payable balance$/, "کوئی قابلِ ادائیگی ٹیکس بیلنس نہیں");
  const agedLabel = (label: string) => !ur ? label : ({
    "Current": "موجودہ", "1-30 days overdue": "1-30 دن زائد المیعاد",
    "31-60 days overdue": "31-60 دن زائد المیعاد", "Over 60 days": "60 دن سے زیادہ",
  } as Record<string, string>)[label] ?? label;
  return (
    <section aria-label={L("Reports", "رپورٹس")} className="mt-4">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label>{L("From", "سے")} <input type="date" aria-label={L("Reports from date", "رپورٹس کی شروع تاریخ")} value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>{L("To / as at", "تک / بتاریخ")} <input type="date" aria-label={L("Reports to date", "رپورٹس کی آخری تاریخ")} value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>{L("All dates", "تمام تاریخیں")}</button>}
        <span className="text-ink-muted">{ur ? `نفع و نقصان مدت استعمال کرتا ہے۔ بیلنس شیٹ آخری تاریخ تک ہے۔ مدت میں ${inPeriod.length} پوسٹ شدہ اندراجات۔` : `Profit and loss uses the period. Balance sheet is as at the end date. ${inPeriod.length} posted entries in period.`}</span>
      </div>
      {invalidRange && <p className="mb-4 text-sm text-warning">{L("From date is after To date, so profit and loss matches no entries.", "شروع تاریخ آخری تاریخ کے بعد ہے، اس لیے نفع و نقصان کسی اندراج سے نہیں ملتا۔")}</p>}
      <div className="mb-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{L("Period close checklist", "مدت بندش چیک لسٹ")}</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {closeChecklist(entries, documents, bankLines, pack, today, items).map((check) => (
            <li key={check.label} className="flex gap-2">
              <span aria-hidden>{check.ok ? "✓" : "○"}</span>
              <span>{checkLabel(check.label)}</span>
              <span className="ms-auto text-ink-muted">{checkDetail(check.detail)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink-muted">
          {lockDate ? (ur ? `مدت ${formatDate(lockDate, locale)} تک بند ہے۔` : `Period locked to ${formatDate(lockDate, locale)}.`)
            : closeReady(closeChecklist(entries, documents, bankLines, pack, today, items))
              ? L("Ready to lock the period.", "مدت بند کرنے کے لیے تیار ہے۔")
              : L("Clear the open items, then lock the period.", "کھلے آئٹمز صاف کریں، پھر مدت بند کریں۔")}
          {" "}{L("Lock covers journal postings; module locks cover documents, bank, payroll and inventory.", "بندش جرنل پوسٹنگز پر ہے؛ ماڈیول لاک دستاویزات، بینک، پے رول اور انوینٹری پر ہیں۔")}
        </p>
        {!lockDate && (
          <button disabled={!closeReady(closeChecklist(entries, documents, bankLines, pack, today, items))}
            className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
            onClick={() => { if (window.confirm(ur ? `مدت ${formatDate(today, locale)} تک بند کریں؟ اس تاریخ یا اس سے پہلے کی پوسٹنگز مسترد ہوں گی۔` : `Lock period to ${formatDate(today, locale)}? Postings on or before that date will be refused.`)) onLockPeriod(); }}>
            {ur ? `مدت ${formatDate(today, locale)} تک بند کریں` : `Lock period to ${formatDate(today, locale)}`}
          </button>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Profit and loss")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Income", "آمدنی")}</h3>
        <ReportRows lines={pl.income} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Expenses", "اخراجات")}</h3>
        <ReportRows lines={pl.expenses} currency={currency} locale={locale} />
        <p className="mt-2 flex border-t border-hairline pt-2 text-sm font-semibold">
          {L("Net profit", "خالص نفع")} <span className="money ms-auto">{money(pl.netProfit)}</span>
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Balance sheet")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Assets", "اثاثے")}</h3>
        <ReportRows lines={bs.assets} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Liabilities", "واجبات")}</h3>
        <ReportRows lines={bs.liabilities} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Equity", "ایکویٹی")}</h3>
        <ReportRows lines={bs.equity} currency={currency} locale={locale} />
        <p className="mt-2 flex text-sm">
          {L("Retained earnings (net profit)", "محفوظ آمدنی (خالص نفع)")} <span className="money ms-auto">{money(bs.retainedEarnings)}</span>
        </p>
        <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
          {bs.balances ? L("Balance sheet balances.", "بیلنس شیٹ متوازن ہے۔") : L("Balance sheet does not balance. Investigate.", "بیلنس شیٹ متوازن نہیں۔ جانچ کریں۔")}
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Aged receivables")}</h2>
        <p className="mt-1 text-sm text-ink-muted">{ur ? `صرف پوسٹ شدہ دستاویزات، ${formatDate(to || today, locale)} تک پرانی۔ مسودے پوسٹ ہونے تک کام کی قطار میں رہتے ہیں۔` : `Posted documents only, aged as at ${formatDate(to || today, locale)}. Drafts sit in the work queue until posted.`}</p>
        {(() => { const a = agedReceivables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{agedLabel(label as string)}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">{L("Aged payables", "پرانے قابلِ ادائیگی")}</h2>
        {(() => { const a = agedPayables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{agedLabel(label as string)}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">{L("Tax summary", "ٹیکس خلاصہ")}</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {taxSummary(inPeriod).map((row) => (
            <li key={row.code} className="flex flex-wrap gap-x-3 gap-y-1">
              <span className="font-mono">{row.code}</span>
              <span className="text-ink-muted">{L("net", "خالص")} <span className="money">{money(row.net)}</span></span>
              <span className="text-ink-muted">{L("output", "آؤٹ پٹ")} <span className="money">{money(row.output)}</span></span><span className="text-ink-muted">{L("input", "ان پٹ")} <span className="money">{money(row.input)}</span></span><span className="ms-auto">{L("net payable", "خالص قابلِ ادائیگی")} <span className="money">{money(row.tax)}</span></span>
            </li>
          ))}
          {taxSummary(inPeriod).length === 0 && <li className="text-ink-muted">{L("No coded tax lines in period.", "مدت میں کوئی کوڈ شدہ ٹیکس لائن نہیں۔")}</li>}
        </ul>
        <button className="mt-3 text-xs underline" onClick={() => {
          const asAt = entries.filter((e) => !to || e.date <= to);
          const csv = reportCsv([...balancesOf(asAt)].map(([account, amount]) => ({ account, amount })), 2);
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
          const a = document.createElement("a");
          a.href = url; a.download = "ledgink-trial-balance.csv"; a.click();
          URL.revokeObjectURL(url);
        }}>{ur ? `ٹرائل بیلنس CSV ڈاؤن لوڈ کریں${to ? ` بتاریخ ${formatDate(to, locale)}` : ""}` : `Download trial balance CSV${to ? ` as at ${formatDate(to, locale)}` : ""}`}</button>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3 md:col-span-2">
        <h2 className="text-sm font-semibold">{panelTitle("Account ledger")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...accountBalances(entries.filter((e) => !to || e.date <= to)).keys()].sort().map((account) => (
            <button key={account} onClick={() => setLedgerAccount(account)}
              aria-pressed={ledgerAccount === account}
              className={`rounded-md border border-hairline px-2 py-0.5 text-xs hover:bg-accent-soft ${ledgerAccount === account ? "bg-accent-soft font-medium" : ""}`}>
              {account}
            </button>
          ))}
        </div>
        {ledgerAccount && (
          <TrapDialog label={ur ? `کھاتہ تفصیل ${ledgerAccount}` : `Account drill ${ledgerAccount}`} onClose={() => setLedgerAccount("")}
            className="fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">{ledgerAccount}</h3>
              <button className="ms-auto text-sm underline" onClick={() => setLedgerAccount("")}>{L("Close", "بند کریں")}</button>
            </div>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-start text-xs text-ink-muted">
              <th>{L("Entry", "اندراج")}</th><th>{L("Date", "تاریخ")}</th><th>{L("Description", "تفصیل")}</th>
              <th className="text-end">{L("Debit", "ڈیبٹ")}</th><th className="text-end">{L("Credit", "کریڈٹ")}</th><th className="text-end">{L("Balance", "بیلنس")}</th>
            </tr></thead>
            <tbody>
              {accountLedger(entries.filter((e) => !to || e.date <= to), ledgerAccount).map((row, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="font-mono">#{row.seq}</td><td>{formatDate(row.date, locale)}</td><td>{row.description}</td>
                  <td className="money">{row.debit ? money(row.debit) : ""}</td>
                  <td className="money">{row.credit ? money(row.credit) : ""}</td>
                  <td className="money">{money(row.running)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </TrapDialog>
        )}
      </div>
      </div>
    </section>
  );
}

