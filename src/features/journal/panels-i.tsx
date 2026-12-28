// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { cashMovement } from "../../core/cash-chart";
import { workQueue } from "../../core/work-queue";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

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
          : <div className="mt-3 flex h-24 items-end gap-2" role="img" aria-label="Cash movement chart">
              {cashMovement(entries).map((move) => (
                <div key={move.seq} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <div title={`#${move.seq} ${move.date} ${money(move.amountMinor)}`}
                    className="mx-auto w-full max-w-16 rounded-t"
                    style={{ height: `${move.heightPercent * 0.82}%`, minHeight: "8px",
                      background: move.amountMinor >= 0n ? "var(--brass)" : "var(--proof-bad)" }} />
                  <span className="text-[10px] text-ink-muted">#{move.seq} · {move.date.slice(5)}</span>
                </div>
              ))}
            </div>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Ready for review · overdue first</h2>
        {queue.length === 0
          ? <p className="mt-1 text-sm text-ink-muted">Nothing waiting. Books are clear.</p>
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
        <h2 className="text-sm font-semibold">Recent activity</h2>
        <ul className="mt-1 divide-y divide-hairline text-sm">
          {entries.slice(-5).reverse().map((e) => (
            <li key={e.seq} className="flex gap-3 py-2">
              <span className="shrink-0 text-ink-muted">#{e.seq}</span>
              <span className="shrink-0 whitespace-nowrap">{e.date}</span>
              <span className="min-w-0 flex-1 truncate" title={e.lines[0]?.description || e.lines[0]?.account}>{e.lines[0]?.description || e.lines[0]?.account}</span>
              <span className="money ms-auto">{money(e.lines.reduce((n, l) => n + (l.amountMinor > 0n ? l.amountMinor : 0n), 0n))}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function OpeningBalances({ chart, onPost }: {
  chart: Account[];
  onPost: (rows: { account: string; amount: string }[]) => void;
}) {
  const [rows, setRows] = useState([{ account: "", amount: "" }]);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Opening balances" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Opening balances")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Signed amounts: debit positive, credit negative. Difference posts to opening equity so the entry balances.
      </p>
      <div className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <AriaSelect label={`Opening account ${i + 1}`} value={row.account || "none"}
              onChange={(value) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, account: value === "none" ? "" : value } : r))}
              options={[{ value: "none", label: "Choose account" },
                ...chart.filter((a) => !a.archived).map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
            <label className="text-sm">Amount <input aria-label={`Opening amount ${i + 1}`} placeholder="Signed amount" value={row.amount}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
              className={`${inputCls} w-36`} /></label>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setRows((prev) => [...prev, { account: "", amount: "" }])}>Add row</button>
        <button disabled={!rows.some((r) => r.account && r.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onPost(rows)}>Post opening balances</button>
      </div>
    </section>
  );
}

