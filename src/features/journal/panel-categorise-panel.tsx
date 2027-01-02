// SPDX-License-Identifier: Apache-2.0

import { fill, panelTitle, makeL } from "../../i18n/catalog";
import { formatList, formatPercent } from "../../core/dates";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";


import { suggestCategory } from "../../core/categorise";



export function CategorisePanel({ entries, locale = "en-AU" }: { entries: PostedEntry[]; locale?: string }) {
  const L = makeL(locale);
  const [description, setDescription] = useState("");
  const suggestion = suggestCategory(entries, description, undefined, locale);
  return (
    <section aria-label={L("Categorise suggestions")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Categorise suggestion (no AI)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Word matching against your own posted history. Nothing leaves this device, no model involved.")}</p>
      <label className="mt-2 block text-sm">{L("Bank description")} <input maxLength={1000} aria-label={L("Bank description")} placeholder={L("Bank line description")} value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      <p className="mt-2 text-sm">
        {description.trim()
          ? suggestion
            ? <>{L("Suggested account")}<strong>{suggestion.account}</strong> {fill(L("({confidence} confidence, matched {words})"), { confidence: formatPercent(suggestion.confidence, locale, 0), words: formatList(suggestion.matchedWords, locale) })}</>
            : L("No suggestion from history yet. Categorise once and it learns the words.")
          : L("Type a bank description to see the suggestion.")}
      </p>
    </section>
  );
}

