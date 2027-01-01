// SPDX-License-Identifier: Apache-2.0

import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";


import { docTotal, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";




export function ReceivingPanel({ documents, pack, currency, locale, onReceive }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  onReceive: (doc: Document) => void;
}) {
  const L = makeL(locale);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const pos = documents.filter((d) => d.kind === "po");
  return (
    <section aria-label={L("Purchase order receiving")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Purchase order receiving")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Receiving posts inventory against accounts payable and converts the order to a bill draft.")}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {pos.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docTotal(d, pack))}</span>
            <button aria-label={fill(L("Receive goods {number}"), { number: d.number })} className="ms-auto text-xs underline" onClick={() => onReceive(d)}>{L("Receive goods")}</button>
          </li>
        ))}
        {pos.length === 0 && <li className="text-ink-muted">{L("No purchase orders yet. Add one above with a contact and amount.")}</li>}
      </ul>
    </section>
  );
}

