// SPDX-License-Identifier: Apache-2.0
import { todayIso, MIN_INPUT_DATE, MAX_INPUT_DATE } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { fill, makeL } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";



import { taxBoxes } from "../../core/tax-worksheet";



export function TaxWorksheetPanel({ entries, accounts, currency, locale, title, codes, labels, note }: {
  entries: PostedEntry[]; accounts?: import("../../core/accounts").Account[]; currency: CurrencyCode; locale: string;
  title: string; codes: string[]; note: string;
  labels: { sales: string; purchases: string; output: string; input: string; net: string };
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const tr = (text: string) => L(text);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalidRange = Boolean(from && to && from > to);
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const b = taxBoxes(entries, codes, from, to, accounts);
  const rows: [string, bigint][] = [
    [labels.sales, b.salesNetMinor], [labels.purchases, b.purchasesNetMinor],
    [labels.output, b.outputTaxMinor], [labels.input, b.inputTaxMinor],
    [labels.net, b.netTaxMinor],
  ];
  return (
    <section aria-label={tr(title)} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{tr(title)}</h2>
      <p className="mt-1 text-sm text-ink-muted">{tr(note)}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <label>{L("From")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={fill(L("{title} from date"), { title: tr(title) })} value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>{L("To")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={fill(L("{title} to date"), { title: tr(title) })} value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <button className="underline" onClick={() => { const t = todayIso(); setFrom(`${t.slice(0, 7)}-01`); setTo(t); }}>{L("This month")}</button>
        <button className="underline" onClick={() => { const t = todayIso(); setFrom(`${t.slice(0, 4)}-01-01`); setTo(t); }}>{L("This year")}</button>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>{L("All dates")}</button>}
        <span className="self-center text-ink-muted">{pluralText(locale, inPeriod.length, "postedEntriesInPeriod")}</span>
      </div>
      {invalidRange && <p className="mt-1 text-sm text-warning">{L("From date is after To date, so no entries match.")}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex border-t border-hairline py-1">
            <span>{tr(label)}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

