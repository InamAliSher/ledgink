// SPDX-License-Identifier: Apache-2.0

import {panelTitle, makeL, matchesLocalisedText } from "../../i18n/catalog";
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { revaluations, type Revaluation } from "../../core/fx-revaluation";
import { canonicalDecimal } from "../../core/decimal";




export function FxRevaluationPanel({ documents, pack, currency, locale, onPost }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  onPost: (rows: Revaluation[], rate: string) => void;
}) {
  const L = makeL(locale);
  const [code, setCode] = useState("USD");
  const [rate, setRate] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const [search, setSearch] = useState("");
  const rows = rate ? revaluations(documents, pack, code.toUpperCase(), canonicalDecimal(rate, locale) ?? rate) : [];
  const capped = capList(rows.filter((r) => matchesLocalisedText(locale, search, [r.doc.number, r.doc.contact])));
  return (
    <section aria-label={L("FX revaluation")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("FX revaluation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Currency")} <input maxLength={3} aria-label={L("Revaluation currency")} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${inputCls} w-24`} /></label>
        <label className="text-sm">{L("New rate")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("New exchange rate")} placeholder={L("New rate")} value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!rate.trim() || rows.length === 0}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => onPost(rows, rate)}>{L("Post revaluation")}</button>
      </div>
      {rows.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search documents")} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {capped.visible.map((r) => (
          <li key={r.doc.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} {r.doc.contact}</span>
            <span className={r.diffMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              {r.diffMinor < 0n ? "loss" : "gain"}{" "}<span className="money">{money(r.diffMinor)}</span></span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">{L("Enter a new rate to preview open foreign documents.")}</li>}
      </ul>
      <ListCapNote capped={capped} locale={locale} />
    </section>
  );
}

