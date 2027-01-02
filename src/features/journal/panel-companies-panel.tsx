// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL, matchesLocalisedText } from "../../i18n/catalog";
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";

import { useState } from "react";






export function CompaniesPanel({ companies, active, onSwitch, onAdd, locale = "en-AU" }: {
  companies: string[]; active: string; locale?: string;
  onSwitch: (name: string) => void; onAdd: (name: string) => void;
}) {
  const L = makeL(locale);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const capped = capList([...companies].sort((a, b) => Number(b === active) - Number(a === active)).filter((c) => matchesLocalisedText(locale, search, [c])));
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Companies")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Companies")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Separate books per company on this device. Active:")} <strong>{active}</strong>
      </p>
      {companies.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Companies")}`} value={search} onChange={setSearch} />}
      <div className="mt-2 flex flex-wrap gap-2">
        {capped.visible.map((c) => (
          <button key={c} disabled={c === active}
            className="rounded-md border border-hairline px-3 py-1 text-sm disabled:font-semibold"
            onClick={() => onSwitch(c)}>{c}</button>
        ))}
        <label className="text-sm">{L("Company")} <input maxLength={120} aria-label={L("New company name")} placeholder={L("New company")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? L("Enter a name first") : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => onAdd(name)}>{L("Add company")}</button>
      </div>
      <ListCapNote capped={capped} locale={locale} />
    </section>
  );
}

