// SPDX-License-Identifier: Apache-2.0
import { todayIso, formatNumber, formatUnit } from "../../core/dates";
import { fill, makeL } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";


import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { cashflowForecast } from "../../core/cashflow";




export function CashflowPanel({ documents, pack, currency, locale, openingMinor = 0n }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string; openingMinor?: bigint | undefined;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const weekLabel = (label: string) => label === "Overdue + this week"
    ? L("Overdue + this week")
    : fill(L("Week {number}"), { number: formatNumber(Number(label.replace(/^Week /, "")), locale) });
  const rows = cashflowForecast(documents, pack, todayIso());
  let running = openingMinor;
  return (
    <section aria-label={L("Cashflow forecast")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{fill(L("Cashflow forecast · next {weeks} · in, out, net"), { weeks: formatUnit(4, "week", locale, "long") })}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Posted and draft invoices and bills by due date, running from cash at bank.")}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => { running += r.netMinor; return (
          <li key={r.label} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{weekLabel(r.label)}</span>
            <span className="text-proof-ok">{L("in")}{" "}<span className="money">{money(r.inMinor)}</span></span>
            <span className="text-proof-bad">{L("out")}{" "}<span className="money">{money(r.outMinor)}</span></span>
            <span className="ms-auto">{fill(L("net {amount}"), { amount: money(r.netMinor) })}
              {" "}· {L("running")}{" "}<span className="money">{money(running)}</span></span>
          </li> ); })}
      </ul>
    </section>
  );
}

