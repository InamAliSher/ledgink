// SPDX-License-Identifier: Apache-2.0
import { TrapDialog } from "../../ui/TrapDialog";

import { compareDisplayNames, fill, localiseAccountLabel, panelTitle, makeL } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { formatDate, formatNumber, formatRange, todayIso } from "../../core/dates";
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
  const L = makeL(locale);
  const agedLabel = (label: string) => ({
    "Current": L("Current"),
    "1-30 days": fill(L("{range} days"), { range: formatRange(1, 30, locale) }),
    "31-60 days": fill(L("{range} days"), { range: formatRange(31, 60, locale) }),
    "Over 60 days": fill(L("Over {threshold} days"), { threshold: formatNumber(60, locale) }),
    "Net profit": L("Net profit"), "Retained earnings": L("Retained earnings"),
  } as Record<string, string>)[label]
    ?? localiseAccountLabel(locale, label);
  const today = todayIso();
  const pl = profitLoss(entries, chart, "", "", locale);
  const bs = balanceSheet(entries, chart, "", locale);
  const ar = agedReceivables(documents, pack, today);
  const ap = agedPayables(documents, pack, today);
  const balances = [...accountBalances(entries).entries()].sort(([a], [b]) => compareDisplayNames(locale)(localiseAccountLabel(locale, a), localiseAccountLabel(locale, b)));
  const section = (title: string, rows: [string, bigint][], summary?: [string, bigint]) => {
    const capped = capList(rows);
    return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {keyed(capped.visible, ([label]) => label).map(({ item: [label, value], key }) => (
          <li key={key} className="flex border-t border-hairline py-1">
            <span>{agedLabel(label)}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
        {rows.length === 0 && !summary && <li className="text-ink-muted">{L("Nothing yet.")}</li>}
        {summary && (
          <li className="flex border-t border-hairline py-1 font-semibold">
            <span>{agedLabel(summary[0])}</span><span className="money ms-auto">{money(summary[1])}</span>
          </li>
        )}
      </ul>
      <ListCapNote capped={capped} locale={locale} />
    </div>
    );
  };
  return (
    <section aria-label={L("Report pack")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Report pack")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Trial balance, profit and loss, balance sheet, aged receivables and payables, tax summary. One print, save as PDF.")}
      </p>
      <div className="no-print mt-2 flex gap-2">
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? L("Hide pack") : L("Preview pack")}</button>
        {open && (
          <button className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => window.print()}>{L("Print / save PDF")}</button>
        )}
      </div>
      {open && (
        <TrapDialog label={L("Report pack")} onClose={() => setOpen(false)} className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{L("Ledgink report pack")}</p>
            <button className="no-print rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setOpen(false)}>{L("Close pack")}</button>
          </div>
          <h3 className="mt-1 text-2xl font-semibold">{fill(L("Reports at {date}"), { date: formatDate(today, locale) })}</h3>
          {section(L("Trial balance"), balances)}
          {section(L("Profit and loss"), [
            ...pl.income.map((l): [string, bigint] => [l.account, l.amount]),
            ...pl.expenses.map((l): [string, bigint] => [l.account, -l.amount]),
          ], ["Net profit", pl.netProfit])}
          {section(L("Balance sheet"), [
            ...bs.assets.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.liabilities.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.equity.map((l): [string, bigint] => [l.account, l.amount]),
          ], ["Retained earnings", bs.retainedEarnings])}
          {section(L("Aged receivables"), [["Current", ar.current], ["1-30 days", ar.d30], ["31-60 days", ar.d60], ["Over 60 days", ar.d90plus]])}
          {section(L("Aged payables"), [["Current", ap.current], ["1-30 days", ap.d30], ["31-60 days", ap.d60], ["Over 60 days", ap.d90plus]])}
          {section(L("Tax summary"), taxSummary(entries, locale).map((r): [string, bigint] => [fill(L("{name} tax"), { name: r.code }), r.tax]))}
          <p className="mt-4 text-xs text-ink-muted">
            {bs.balances ? L("Balance sheet balances.") : L("Balance sheet does not balance. Investigate.")}
            {" "}{L("Generated locally by Ledgink.")}
          </p>
        </TrapDialog>
      )}
    </section>
  );
}

