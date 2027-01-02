// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";
import { formatNumber, MIN_INPUT_DATE, MAX_INPUT_DATE } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";


import { saftXml } from "../../core/saft";



export function SaftPanel({ accounts, entries, currency, locale = "en-AU" }: {
  locale?: string;
  accounts: { code: string; name: string; role: string }[];
  entries: PostedEntry[]; currency: CurrencyCode;
}) {
  const L = makeL(locale);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const invalidRange = Boolean(from && to && from > to);
  const download = () => {
    const blob = new Blob([saftXml(accounts as never, entries, L("My books"), currency, from, to)], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "ledgink-saft.xml"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label={L("SAF-T export")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("SAF-T export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {pluralText(locale, entries.length, "saftPostedEntries", { count: formatNumber(inPeriod.length, locale), total: formatNumber(entries.length, locale) })}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("From")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={L("SAF-T from date")} value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">{L("To")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={L("SAF-T to date")} value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      </div>
      {invalidRange && <p className="mt-1 text-sm text-warning">{L("From date is after To date.")}</p>}
      <button disabled={invalidRange} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed" onClick={download}>
        {L("Download SAF-T XML")}
      </button>
    </section>
  );
}

