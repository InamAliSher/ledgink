// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import {panelTitle, makeL, fill, localiseMessage, matchesLocalisedText } from "../../i18n/catalog";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import type { BankLine } from "../../core/bank";

import { categorisedCount, suggestAccount, type BankRule } from "../../core/bank-rules";
import { formatDate, formatNumber } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";



export function BankRulesPanel({ rules, lines, chart, onAdd, onRemove, onCreateDraft, locale = "en-AU" }: {
  rules: BankRule[]; lines: BankLine[]; chart: { code: string; name: string }[]; locale?: string;
  onAdd: (contains: string, account: string) => void;
  onRemove: (id: string) => void;
  onCreateDraft: (line: BankLine, account: string) => void;
}) {
  const L = makeL(locale);
  const [contains, setContains] = useState("");
  const [account, setAccount] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const [search, setSearch] = useState("");
  const unmatched = lines.filter((l) => l.matchedEntrySeq === null);
  const cappedRules = capList(rules.filter((r) => matchesLocalisedText(locale, search, [r.contains, r.account])));
  const cappedUnmatched = capList(unmatched.filter((l) => matchesLocalisedText(locale, search, [l.description, l.date])));
  return (
    <section aria-label={L("Bank rules")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Bank rules")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {fill(L("Auto-categorise unmatched bank lines. {match}"), { match: pluralText(locale, unmatched.length, "bankRulesMatch", { matched: formatNumber(categorisedCount(lines, rules), locale), total: formatNumber(unmatched.length, locale) }) })}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Contains")} <input maxLength={1000} aria-label={L("Rule contains")} placeholder={L("Description contains")} value={contains}
          onChange={(e) => setContains(e.target.value)} className={inputCls} /></label>
        <AriaSelect locale={locale} label={L("Rule account")} value={account || "none"}
          onChange={(value) => setAccount(value === "none" ? "" : value)}
          options={[{ value: "none", label: L("Account") },
            ...chart.map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
        <button disabled={!contains.trim() || !account}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onAdd(contains, account); setContains(""); }}>{L("Add rule")}</button>
      </div>
      {(rules.length > MAX_RENDERED_ROWS || unmatched.length > MAX_RENDERED_ROWS) && <ListSearch locale={locale} label={`${L("Search")} — ${L("Bank rules")}`} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {cappedRules.visible.map((r) => (
          <li key={r.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>“{r.contains}” → {r.account}</span>
            <button aria-label={fill(L("Remove rule {contains}"), { contains: r.contains })} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>{L("Remove")}</button>
          </li>
        ))}
        {cappedUnmatched.visible.map((l) => {
          const suggested = suggestAccount(l, rules);
          return suggested ? (
            <li key={l.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{formatDate(l.date, locale)} {localiseMessage(locale, l.description)}</span>
              <span className="text-proof-ok">→ {suggested}</span>
              <button aria-label={fill(L("Create categorised draft {description}"), { description: localiseMessage(locale, l.description) })} className="ms-auto text-xs underline" onClick={() => onCreateDraft(l, suggested)}>
                {L("Create categorised draft")}
              </button>
            </li>
          ) : null;
        })}
      </ul>
      <ListCapNote capped={cappedRules} locale={locale} />
      <ListCapNote capped={cappedUnmatched} locale={locale} />
    </section>
  );
}

