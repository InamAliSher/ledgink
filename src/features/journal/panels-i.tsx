// SPDX-License-Identifier: Apache-2.0

import { EmptyState } from "../../ui/EmptyState";
import { PageHeader } from "../../ui/PageHeader";
import { Toolbar } from "../../ui/Toolbar";
import { cashMovement } from "../../core/cash-chart";
import { workQueue } from "../../core/work-queue";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";


import { type Account } from "../../core/accounts";
import { docBalance, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import { type BankLine } from "../../core/bank";
import { accountBalances as balancesOf } from "../../core/ledger";
import { profitLoss as plOf } from "../../core/reports";

export function WorkQueue({ entries, documents, bankLines, pack, currency, locale, chart, today }: {
  entries: PostedEntry[]; documents: Document[]; bankLines: BankLine[];
  pack: CountryPack; currency: CurrencyCode; locale: string; chart: Account[]; today: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const overdue = documents.filter((d) => d.kind === "invoice" && d.status !== "draft"
    && docBalance(d, pack) > 0n && d.dueDate < today);
  const cash = balancesOf(entries).get("1010 Bank — Main") ?? 0n;
  const profit = plOf(entries, chart).netProfit;
  const empty = entries.length === 0 && documents.length === 0;
  const queue = workQueue(entries, documents, bankLines, pack, today)
    .map((item) => ({ label: item.label, value: money(item.amountMinor) }));
  if (empty) {
    return (
      <section aria-label="Work queue" className="mt-4 rounded-xl border border-hairline bg-paper-raised px-6 py-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Ledger desk</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Your books, in permanent ink.</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          Start with demo data in Settings, post a journal entry, or create your first invoice.
          Everything stays in this browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <button className="rounded-md bg-accent px-3 py-1.5 font-medium text-on-accent"
            onClick={() => { window.location.hash = "settings"; }}>1 · Load demo data</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "invoices"; }}>2 · Create an invoice</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "journal"; }}>3 · Post with proof</button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Work queue" className="mt-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-4">
        {([[`Cash at bank (${currency})`, money(cash)], [`Net profit (${currency})`, money(profit)],
          ["Overdue invoices", overdue.length ? String(overdue.length) : "None"],
          ["Posted entries", String(entries.length)]] as [string, string][]).map(([label, value]) => (
          <div key={label} className="bg-paper-raised px-4 py-3">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">Cash movement</h2>
          <p className="text-xs text-ink-muted">Bank account, signed, latest first in activity below</p>
        </div>
        {cashMovement(entries).length === 0
          ? <p className="mt-2 text-sm text-ink-muted">No bank movement posted yet.</p>
          : <div className="mt-3 flex h-28 items-end gap-2 border-b border-hairline" role="img" aria-label="Cash movement chart, signed amounts, zero line at base">
              {cashMovement(entries).map((move) => (
                <div key={move.seq} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <div title={`#${move.seq} ${move.date} ${money(move.amountMinor)}`}
                    className="mx-auto w-full max-w-16 rounded-t"
                    style={{ height: `${move.heightPercent * 0.82}%`, minHeight: "8px",
                      background: move.amountMinor >= 0n ? "var(--brass)" : "var(--proof-bad)" }} />
                  <span className="text-[10px] text-ink-muted">#{move.seq} · {move.date.slice(5)}</span>
                  <span className="money text-[10px] text-ink-muted">{money(move.amountMinor)}</span>
                </div>
              ))}
            </div>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <Toolbar label="Work queue"><PageHeader title="Ready for review · overdue first" /></Toolbar>
        {queue.length === 0
          ? <EmptyState>Nothing waiting. Books are clear.</EmptyState>
          : <ul className="mt-1 divide-y divide-hairline text-sm">
              {queue.map((q, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[var(--brass)]" aria-hidden />
                  <span>{q.label}</span>
                  <span className="money ms-auto font-medium">{q.value}</span>
                </li>
              ))}
            </ul>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <PageHeader title="Recent activity" />
        <table className="mt-1 w-full text-sm">
          <thead><tr className="text-start text-xs text-ink-muted"><th scope="col" className="py-1 pe-3 font-medium">Entry</th><th scope="col" className="py-1 pe-3 font-medium">Date</th><th scope="col" className="py-1 pe-3 font-medium">Description</th><th scope="col" className="py-1 text-end font-medium">Amount</th></tr></thead>
          <tbody className="divide-y divide-hairline">
          {entries.slice(-5).reverse().map((e) => (
            <tr key={e.seq}>
              <td className="py-2 pe-3 text-ink-muted">#{e.seq}</td>
              <td className="whitespace-nowrap py-2 pe-3">{e.date}</td>
              <td className="max-w-0 truncate py-2 pe-3" title={e.lines[0]?.description || e.lines[0]?.account}>{e.lines[0]?.description || e.lines[0]?.account}</td>
              <td className="money py-2 text-end">{money(e.lines.reduce((n, l) => n + (l.amountMinor > 0n ? l.amountMinor : 0n), 0n))}</td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

