// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";


import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { cashflowForecast } from "../../core/cashflow";




export function CashflowPanel({ documents, pack, currency, locale, openingMinor = 0n }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string; openingMinor?: bigint | undefined;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const rows = cashflowForecast(documents, pack, new Date().toISOString().slice(0, 10));
  let running = openingMinor;
  return (
    <section aria-label="Cashflow forecast" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Cashflow forecast · next 4 weeks · in, out, net")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Posted and draft invoices and bills by due date, running from cash at bank.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => { running += r.netMinor; return (
          <li key={r.label} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.label}</span>
            <span className="text-proof-ok">in{" "}<span className="money">{money(r.inMinor)}</span></span>
            <span className="text-proof-bad">out{" "}<span className="money">{money(r.outMinor)}</span></span>
            <span className="ms-auto">net{" "}<span className="money">{money(r.netMinor)}</span>
              {" "}· running{" "}<span className="money">{money(running)}</span></span>
          </li> ); })}
      </ul>
    </section>
  );
}

