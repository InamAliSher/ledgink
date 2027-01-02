// SPDX-License-Identifier: Apache-2.0
import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { todayIso } from "../../core/dates";

import { fill, panelTitle, makeL } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { formatMoney, type CurrencyCode } from "../../core/money";


import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";


import { overdueInvoices, reminderMailto } from "../../core/reminders";



export function RemindersPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const rows = overdueInvoices(documents, pack, todayIso());
  return (
    <section aria-label={L("Invoice reminders")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Invoice reminders")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {capList(rows).visible.map((r) => (
          <li key={r.doc.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} · {r.doc.contact}</span>
            <span className="text-proof-bad">{pluralText(locale, r.daysOverdue, "daysOverdue")}</span>
            <span className="money">{money(r.balanceMinor)}</span>
            <a aria-label={fill(L("Send reminder draft {number}"), { number: r.doc.number })} className="ms-auto text-xs underline" href={reminderMailto(r, currency, locale)}>
              {L("Send reminder draft")}
            </a>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("Nothing overdue.")}</li>}
      </ul>
      <ListCapNote capped={capList(rows)} locale={locale} />
    </section>
  );
}

