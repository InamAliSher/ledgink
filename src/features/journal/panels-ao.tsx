// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { bookValue, monthlyDepreciation, type FixedAsset } from "../../core/assets";



export function AssetsPanel({ assets, currency, locale, onAdd, onDepreciate }: {
  assets: FixedAsset[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string, cost: string, lifeYears: string, salvage: string, acquiredOn: string) => void;
  onDepreciate: (asset: FixedAsset) => void;
}) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [life, setLife] = useState("");
  const [salvage, setSalvage] = useState("");
  const [acquiredOn, setAcquiredOn] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Fixed assets" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Fixed assets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Name <input aria-label="Asset name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Cost <input inputMode="decimal" autoComplete="off" aria-label="Asset cost" placeholder="Cost" value={cost}
          onChange={(e) => setCost(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">Life <input inputMode="decimal" autoComplete="off" aria-label="Asset life years" placeholder="Life (years)" value={life}
          onChange={(e) => setLife(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Salvage <input inputMode="decimal" autoComplete="off" aria-label="Asset salvage value" placeholder="Salvage (optional)" value={salvage}
          onChange={(e) => setSalvage(e.target.value)} className={`${inputCls} w-36`} /></label>
        <label className="text-sm">Acquired <input type="date" aria-label="Asset acquired date" value={acquiredOn}
          onChange={(e) => setAcquiredOn(e.target.value)} className={inputCls} /></label>
        <button disabled={!name.trim() || !cost.trim() || !life.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(name, cost, life, salvage, acquiredOn); setName(""); setCost(""); setLife(""); setSalvage(""); setAcquiredOn(""); }}>
          Add asset
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {assets.map((asset) => (
          <li key={asset.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span>{asset.name}</span>
            <span className="text-ink-muted">
              cost{" "}{money(asset.costMinor)} · {asset.lifeYears}y straight-line · {asset.monthsDepreciated} months{asset.salvageMinor ? ` · salvage ${money(asset.salvageMinor)}` : ""}{asset.acquiredOn ? ` · acquired ${asset.acquiredOn}` : ""}
            </span>
            <span>book value{" "}<span className="money">{money(bookValue(asset))}</span></span>
            <span className="text-ink-muted">{money(monthlyDepreciation(asset))}/month</span>
            <button aria-label={`Post depreciation ${asset.name}`} className="ms-auto text-xs underline" onClick={() => onDepreciate(asset)}>
              Post depreciation
            </button>
          </li>
        ))}
        {assets.length === 0 && <li className="text-ink-muted">No fixed assets yet.</li>}
      </ul>
    </section>
  );
}

