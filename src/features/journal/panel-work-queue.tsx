// SPDX-License-Identifier: Apache-2.0
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, makeL, localiseMessage, localiseAccountLabel } from "../../i18n/catalog";

import { EmptyState } from "../../ui/EmptyState";
import { Bidi } from "../../ui/Bidi";
import { PageHeader } from "../../ui/PageHeader";
import { Toolbar } from "../../ui/Toolbar";
import { cashMovement } from "../../core/cash-chart";
import { workQueue } from "../../core/work-queue";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate, formatNumber } from "../../core/dates";
import { type PostedEntry } from "../../core/ledger";


import { bankAccountLabel, type Account } from "../../core/accounts";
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
  const L = makeL(locale);
  const queueLabel = (label: string) => {
    const prefixes: [string, string][] = [
      ["Chase overdue invoice ", L("Chase overdue invoice {rest}")],
      ["Pay bill ", L("Pay bill {rest}")],
      ["Review draft invoice ", L("Review draft invoice {rest}")],
      ["Review draft bill ", L("Review draft bill {rest}")],
      ["Review draft quote ", L("Review draft quote {rest}")],
      ["Review draft order ", L("Review draft order {rest}")],
      ["Review bank line · ", L("Review bank line · {description}")],
    ];
    for (const [prefix, template] of prefixes) {
      if (label.startsWith(prefix)) {
        const rest = label.slice(prefix.length);
        return fill(template, { rest, description: localiseMessage(locale, rest) });
      }
    }
    return label === "Tax payable balance to review" ? L("Tax payable balance to review") : label;
  };
  const overdue = documents.filter((d) => d.kind === "invoice" && d.status !== "draft"
    && docBalance(d, pack) > 0n && d.dueDate < today);
  const cash = balancesOf(entries).get(bankAccountLabel(chart)) ?? 0n;
  const profit = plOf(entries, chart).netProfit;
  const cashMoves = cashMovement(entries, bankAccountLabel(chart));
  const empty = entries.length === 0 && documents.length === 0;
  const queue = workQueue(entries, documents, bankLines, pack, today, chart)
    .map((item) => ({ label: item.label, value: money(item.amountMinor), section: item.section }));
  if (empty) {
    return (
      <section aria-label={L("Work queue")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-6 py-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Ledger desk")}</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">{L("Your books, in permanent ink.")}</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          {L("Start with demo data in Settings, post a journal entry, or create your first invoice. Everything stays in this browser.")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <button className="rounded-md bg-accent px-3 py-1.5 font-medium text-on-accent"
            onClick={() => { window.location.hash = "/settings"; }}>{L("1 · Load demo data")}</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "/invoices"; }}>{L("2 · Create an invoice")}</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "/journal"; }}>{L("3 · Post with proof")}</button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label={L("Work queue")} className="mt-4">
      <div className="rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <Toolbar label={L("Work queue")}><PageHeader title={L("Ready for review · overdue first")} /></Toolbar>
        {queue.length === 0
          ? <EmptyState>{L("Nothing waiting. Books are clear.")}</EmptyState>
          : <ul className="mt-1 divide-y divide-hairline text-sm">
              {keyed(capList(queue).visible, (q) => `${q.section} ${q.label} ${q.value}`).map(({ item: q, key }) => (
                <li key={key} className="flex items-center gap-3 py-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[var(--brass)]" aria-hidden />
                  <a className="underline-offset-2 hover:underline" href={`#/${q.section}`}>{queueLabel(q.label)}</a>
                  <span className="money ms-auto font-medium">{q.value}</span>
                </li>
              ))}
            </ul>}
        <ListCapNote capped={capList(queue)} locale={locale} />
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-4">
        {([[fill(L("{label} ({currency})"), { label: L("Cash at bank"), currency }), money(cash)], [fill(L("{label} ({currency})"), { label: L("Net profit"), currency }), money(profit)],
          [L("Overdue invoices"), overdue.length ? formatNumber(overdue.length, locale) : L("None")],
          [L("Posted entries"), formatNumber(entries.length, locale)]] as [string, string][]).map(([label, value]) => (
          <div key={label} className="bg-paper-raised px-4 py-3">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">{L("Cash movement")}</h2>
          <p className="text-xs text-ink-muted">{L("Bank account, signed, latest first in activity below")}</p>
        </div>
        {cashMoves.length === 0
          ? <p className="mt-2 text-sm text-ink-muted">{L("No bank movement posted yet.")}</p>
          : <div className="mt-3" role="img" aria-label={L("Cash movement chart, signed amounts, zero line in the middle")}>
              <div data-cash-plot className="relative flex h-40 gap-2">
                <div aria-hidden data-cash-zero-line className="absolute inset-x-0 top-1/2 border-t-2 border-ink-muted/60" />
                {cashMoves.map((move) => (
                  <div key={move.seq} className="relative min-w-0 flex-1">
                    <div data-cash-bar title={`#${move.seq} ${formatDate(move.date, locale)} ${money(move.amountMinor)}`}
                      className={`absolute inset-x-0 mx-auto w-full max-w-16 ${move.amountMinor >= 0n ? "bottom-1/2 rounded-t" : "top-1/2 rounded-b"}`}
                      style={{ height: `${move.heightPercent / 2}%`, minHeight: "4px",
                        background: move.amountMinor >= 0n ? "var(--brass)" : "var(--proof-bad)" }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-2">
                {cashMoves.map((move) => (
                  <div key={move.seq} className="flex min-w-0 flex-1 flex-col items-center">
                    <span className="whitespace-nowrap text-[10px] text-ink-muted">#{move.seq} · {formatDate(move.date, locale)}</span>
                    <span className="money whitespace-nowrap text-[10px] text-ink-muted">{money(move.amountMinor)}</span>
                  </div>
                ))}
              </div>
            </div>}
      </div>
      <div className="rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <PageHeader title={L("Recent activity")} />
        <table className="mt-1 w-full table-fixed text-sm">
          <colgroup><col className="w-10" /><col className="w-24" /><col /><col className="w-28" /></colgroup>
          <thead><tr className="text-start text-xs text-ink-muted"><th scope="col" className="py-1 pe-3 font-medium">{L("Entry")}</th><th scope="col" className="py-1 pe-3 font-medium">{L("Date")}</th><th scope="col" className="py-1 pe-3 font-medium">{L("Description")}</th><th scope="col" className="py-1 text-end font-medium">{L("Entry total")}</th></tr></thead>
          <tbody className="divide-y divide-hairline">
          {entries.slice(-5).reverse().map((e) => (
            <tr key={e.seq}>
              <td className="py-2 pe-3 text-ink-muted">#{e.seq}</td>
              <td className="whitespace-nowrap py-2 pe-3">{formatDate(e.date, locale)}</td>
              <td className="max-w-0 truncate py-2 pe-3" title={e.lines[0]?.description ? localiseMessage(locale, e.lines[0].description) : localiseAccountLabel(locale, e.lines[0]?.account ?? "")}><Bidi>{e.lines[0]?.description ? localiseMessage(locale, e.lines[0].description) : localiseAccountLabel(locale, e.lines[0]?.account ?? "")}</Bidi></td>
              <td className="money py-2 text-end">{money(e.lines.reduce((n, l) => n + (l.amountMinor > 0n ? l.amountMinor : 0n), 0n))}</td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  );
}

