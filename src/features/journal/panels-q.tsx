// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";


import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";


import { overdueInvoices, reminderMailto } from "../../core/reminders";



export function RemindersPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const rows = overdueInvoices(documents, pack, new Date().toISOString().slice(0, 10));
  return (
    <section aria-label={L("Invoice reminders", "انوائس یاد دہانیاں")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Invoice reminders")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.doc.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} · {r.doc.contact}</span>
            <span className="text-proof-bad">{ur ? `${r.daysOverdue} دن زائد المیعاد` : `${r.daysOverdue} days overdue`}</span>
            <span className="money">{money(r.balanceMinor)}</span>
            <a aria-label={ur ? `یاد دہانی مسودہ بھیجیں ${r.doc.number}` : `Send reminder draft ${r.doc.number}`} className="ms-auto text-xs underline" href={reminderMailto(r, currency, locale)}>
              {L("Send reminder draft", "یاد دہانی مسودہ بھیجیں")}
            </a>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("Nothing overdue.", "کچھ زائد المیعاد نہیں۔")}</li>}
      </ul>
    </section>
  );
}

