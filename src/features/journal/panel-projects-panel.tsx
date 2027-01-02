// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import {fill, matchesLocalisedText, panelTitle, makeL } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";

import { projectTotals } from "../../core/projects";



export function ProjectsPanel({ projects, entries, currency, locale, onAdd, onTagDraft }: {
  projects: string[]; entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string) => void; onTagDraft: (name: string) => void;
}) {
  const L = makeL(locale);
  const [name, setName] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const [search, setSearch] = useState("");
  const totals = projectTotals(entries, locale);
  const cappedProjects = capList(projects.filter((pr) => matchesLocalisedText(locale, search, [pr])));
  const cappedTotals = capList(totals.filter((t) => matchesLocalisedText(locale, search, [t.project])));
  return (
    <section aria-label={L("Projects")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Projects")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Project")} <input maxLength={200} aria-label={L("Project name")} placeholder={L("Project name")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? L("Enter a name first") : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onAdd(name); setName(""); }}>{L("Add project")}</button>
        {cappedProjects.visible.map((pr) => (
          <button key={pr} className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => onTagDraft(pr)}>{fill(L("Tag draft: {project}"), { project: pr })}</button>
        ))}
      </div>
      {(projects.length > MAX_RENDERED_ROWS || totals.length > MAX_RENDERED_ROWS) && <ListSearch locale={locale} label={`${L("Search")} — ${L("Projects")}`} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {cappedTotals.visible.map((t) => (
          <li key={t.project} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{t.project}</span>
            <span className="text-ink-muted">{fill(L("income {amount}"), { amount: money(t.incomeMinor) })}</span>
            <span className="text-ink-muted">{fill(L("expense {amount}"), { amount: money(t.expenseMinor) })}</span>
            <span>{fill(L("net {amount}"), { amount: money(t.netMinor) })}</span>
          </li>
        ))}
        {totals.length === 0 && <li className="text-ink-muted">{L("No tagged entries yet. Tag a draft, then post it.")}</li>}
      </ul>
      <ListCapNote capped={cappedProjects} locale={locale} />
      <ListCapNote capped={cappedTotals} locale={locale} />
    </section>
  );
}

