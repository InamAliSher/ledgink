// SPDX-License-Identifier: Apache-2.0
import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";
import { useState } from "react";

import { accountLedger, agedPayables, agedReceivables, balanceSheet, profitLoss, reportCsv, taxSummary, type ReportLine } from "../../core/reports";
import { closeChecklist, closeReady } from "../../core/close-checklist";
import type { BankLine } from "../../core/bank";
import type { Account } from "../../core/accounts";
import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { accountBalances as balancesOf } from "../../core/ledger";


function ReportRows({ lines, currency, locale }: {
  lines: ReportLine[]; currency: CurrencyCode; locale: string;
}) {
  return (
    <ul className="mt-1 space-y-1 text-sm">
      {lines.map((l) => (
        <li key={l.account} className="flex items-center gap-3">
          <span>{l.account}</span>
          <span className="money ms-auto">{formatMoney(l.amount, currency, locale)}</span>
        </li>
      ))}
      {lines.length === 0 && <li className="text-ink-muted">None</li>}
    </ul>
  );
}

export function Reports({ entries, chart, currency, locale, documents, bankLines, pack, today, lockDate, onLockPeriod }: {
  entries: PostedEntry[]; chart: Account[]; currency: CurrencyCode; locale: string;
  documents: Document[]; bankLines: BankLine[]; pack: CountryPack; today: string;
  lockDate: string | null; onLockPeriod: () => void;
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
  return (
    <section aria-label="Reports" className="mt-4">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label>From <input type="date" aria-label="Reports from date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>To / as at <input type="date" aria-label="Reports to date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>All dates</button>}
        <span className="text-ink-muted">Profit and loss uses the period. Balance sheet is as at the end date. {inPeriod.length} posted entries in period.</span>
      </div>
      {invalidRange && <p className="mb-4 text-sm text-warning">From date is after To date, so profit and loss matches no entries.</p>}
      <div className="mb-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Period close checklist</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {closeChecklist(entries, documents, bankLines, pack, today).map((check) => (
            <li key={check.label} className="flex gap-2">
              <span aria-hidden>{check.ok ? "✓" : "○"}</span>
              <span>{check.label}</span>
              <span className="ms-auto text-ink-muted">{check.detail}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink-muted">
          {lockDate ? `Period locked to ${lockDate}.`
            : closeReady(closeChecklist(entries, documents, bankLines, pack, today))
              ? "Ready to lock the period."
              : "Clear the open items, then lock the period."}
          {" "}Lock covers journal postings; module locks for documents and payroll are not live yet.
        </p>
        {!lockDate && (
          <button disabled={!closeReady(closeChecklist(entries, documents, bankLines, pack, today))}
            className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => { if (window.confirm(`Lock period to ${today}? Postings on or before that date will be refused.`)) onLockPeriod(); }}>
            Lock period to {today}
          </button>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Profit and loss")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Income</h3>
        <ReportRows lines={pl.income} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Expenses</h3>
        <ReportRows lines={pl.expenses} currency={currency} locale={locale} />
        <p className="mt-2 flex border-t border-hairline pt-2 text-sm font-semibold">
          Net profit <span className="money ms-auto">{money(pl.netProfit)}</span>
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Balance sheet")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Assets</h3>
        <ReportRows lines={bs.assets} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Liabilities</h3>
        <ReportRows lines={bs.liabilities} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Equity</h3>
        <ReportRows lines={bs.equity} currency={currency} locale={locale} />
        <p className="mt-2 flex text-sm">
          Retained earnings (net profit) <span className="money ms-auto">{money(bs.retainedEarnings)}</span>
        </p>
        <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
          {bs.balances ? "Balance sheet balances." : "Balance sheet does not balance. Investigate."}
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Aged receivables")}</h2>
        <p className="mt-1 text-sm text-ink-muted">Posted documents only, aged as at {to || today}. Drafts sit in the work queue until posted.</p>
        {(() => { const a = agedReceivables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{label}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">Aged payables</h2>
        {(() => { const a = agedPayables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{label}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">Tax summary</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {taxSummary(inPeriod).map((row) => (
            <li key={row.code} className="flex gap-3">
              <span className="font-mono">{row.code}</span>
              <span className="text-ink-muted">net <span className="money">{money(row.net)}</span></span>
              <span className="ms-auto">tax <span className="money">{money(row.tax)}</span></span>
            </li>
          ))}
          {taxSummary(inPeriod).length === 0 && <li className="text-ink-muted">No coded tax lines in period.</li>}
        </ul>
        <button className="mt-3 text-xs underline" onClick={() => {
          const asAt = entries.filter((e) => !to || e.date <= to);
          const csv = reportCsv([...balancesOf(asAt)].map(([account, amount]) => ({ account, amount })), 2);
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
          const a = document.createElement("a");
          a.href = url; a.download = "ledgink-trial-balance.csv"; a.click();
          URL.revokeObjectURL(url);
        }}>Download trial balance CSV{to ? ` as at ${to}` : ""}</button>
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
          <div role="dialog" aria-label={`Account drill ${ledgerAccount}`}
            className="fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">{ledgerAccount}</h3>
              <button className="ms-auto text-sm underline" onClick={() => setLedgerAccount("")}>Close</button>
            </div>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-start text-xs text-ink-muted">
              <th>Entry</th><th>Date</th><th>Description</th>
              <th className="text-end">Debit</th><th className="text-end">Credit</th><th className="text-end">Balance</th>
            </tr></thead>
            <tbody>
              {accountLedger(entries.filter((e) => !to || e.date <= to), ledgerAccount).map((row, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="font-mono">#{row.seq}</td><td>{row.date}</td><td>{row.description}</td>
                  <td className="money">{row.debit ? money(row.debit) : ""}</td>
                  <td className="money">{row.credit ? money(row.credit) : ""}</td>
                  <td className="money">{money(row.running)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}

