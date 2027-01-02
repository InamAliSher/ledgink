// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, matchesLocalisedText, panelTitle, makeL } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate, formatUnit, MIN_INPUT_DATE, MAX_INPUT_DATE } from "../../core/dates";

import { useState } from "react";

import { bookValue, monthlyDepreciation, type FixedAsset } from "../../core/assets";



export function AssetsPanel({ assets, currency, locale, onAdd, onDepreciate }: {
  assets: FixedAsset[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string, cost: string, lifeYears: string, salvage: string, acquiredOn: string) => void;
  onDepreciate: (asset: FixedAsset) => void;
}) {
  const L = makeL(locale);
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [life, setLife] = useState("");
  const [salvage, setSalvage] = useState("");
  const [acquiredOn, setAcquiredOn] = useState("");
  const [search, setSearch] = useState("");
  const cappedAssets = capList(assets.filter((a) => matchesLocalisedText(locale, search, [a.name, a.acquiredOn ?? ""])));
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Fixed assets")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Fixed assets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Name")} <input maxLength={200} aria-label={L("Asset name")} placeholder={L("Name")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Cost")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Asset cost")} placeholder={L("Cost")} value={cost}
          onChange={(e) => setCost(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">{L("Life")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Asset life years")} placeholder={L("Life (years)")} value={life}
          onChange={(e) => setLife(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Salvage")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Asset salvage value")} placeholder={L("Salvage (optional)")} value={salvage}
          onChange={(e) => setSalvage(e.target.value)} className={`${inputCls} w-36`} /></label>
        <label className="text-sm">{L("Acquired")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={L("Asset acquired date")} value={acquiredOn}
          onChange={(e) => setAcquiredOn(e.target.value)} className={inputCls} /></label>
        <button disabled={!name.trim() || !cost.trim() || !life.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onAdd(name, cost, life, salvage, acquiredOn); setName(""); setCost(""); setLife(""); setSalvage(""); setAcquiredOn(""); }}>
          {L("Add asset")}
        </button>
      </div>
      {assets.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Fixed assets")}`} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {cappedAssets.visible.map((asset) => (
          <li key={asset.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span>{asset.name}</span>
            <span className="text-ink-muted">
              {fill(L("cost {cost} · {years} straight-line · {months}"), { cost: money(asset.costMinor), years: formatUnit(asset.lifeYears, "year", locale), months: formatUnit(asset.monthsDepreciated, "month", locale) })}{asset.salvageMinor ? fill(L(" · salvage {amount}"), { amount: money(asset.salvageMinor) }) : ""}{asset.acquiredOn ? fill(L(" · acquired {date}"), { date: formatDate(asset.acquiredOn, locale) }) : ""}
            </span>
            <span>{fill(L("book value {amount}"), { amount: money(bookValue(asset)) })}</span>
            <span className="text-ink-muted">{fill(L("{amount}/month"), { amount: money(monthlyDepreciation(asset)) })}</span>
            <button aria-label={fill(L("Post depreciation for {name}"), { name: asset.name })} className="ms-auto text-xs underline" onClick={() => onDepreciate(asset)}>
              {L("Post depreciation")}
            </button>
          </li>
        ))}
        {assets.length === 0 && <li className="text-ink-muted">{L("No fixed assets yet.")}</li>}
      </ul>
      <ListCapNote capped={cappedAssets} locale={locale} />
    </section>
  );
}

