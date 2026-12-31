// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate } from "../../core/dates";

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
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Fixed assets", "مقررہ اثاثے")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Fixed assets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Name", "نام")} <input aria-label={L("Asset name", "اثاثے کا نام")} placeholder={L("Name", "نام")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Cost", "لاگت")} <input inputMode="decimal" autoComplete="off" aria-label={L("Asset cost", "اثاثے کی لاگت")} placeholder={L("Cost", "لاگت")} value={cost}
          onChange={(e) => setCost(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">{L("Life", "عمر")} <input inputMode="decimal" autoComplete="off" aria-label={L("Asset life years", "اثاثے کی عمر سال")} placeholder={L("Life (years)", "عمر (سال)")} value={life}
          onChange={(e) => setLife(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Salvage", "بقایا قدر")} <input inputMode="decimal" autoComplete="off" aria-label={L("Asset salvage value", "اثاثے کی بقایا قدر")} placeholder={L("Salvage (optional)", "بقایا قدر (اختیاری)")} value={salvage}
          onChange={(e) => setSalvage(e.target.value)} className={`${inputCls} w-36`} /></label>
        <label className="text-sm">{L("Acquired", "حاصل کردہ")} <input type="date" aria-label={L("Asset acquired date", "اثاثہ حاصل کرنے کی تاریخ")} value={acquiredOn}
          onChange={(e) => setAcquiredOn(e.target.value)} className={inputCls} /></label>
        <button disabled={!name.trim() || !cost.trim() || !life.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(name, cost, life, salvage, acquiredOn); setName(""); setCost(""); setLife(""); setSalvage(""); setAcquiredOn(""); }}>
          {L("Add asset", "اثاثہ شامل کریں")}
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {assets.map((asset) => (
          <li key={asset.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span>{asset.name}</span>
            <span className="text-ink-muted">
              {L("cost", "لاگت")}{" "}{money(asset.costMinor)} · {asset.lifeYears}{L("y straight-line", " سال سیدھی لکیر")} · {asset.monthsDepreciated} {L("months", "مہینے")}{asset.salvageMinor ? ` · ${L("salvage", "بقایا قدر")} ${money(asset.salvageMinor)}` : ""}{asset.acquiredOn ? ` · ${L("acquired", "حاصل کردہ")} ${formatDate(asset.acquiredOn, locale)}` : ""}
            </span>
            <span>{L("book value", "کتابی قدر")}{" "}<span className="money">{money(bookValue(asset))}</span></span>
            <span className="text-ink-muted">{money(monthlyDepreciation(asset))}/{L("month", "مہینہ")}</span>
            <button aria-label={`${L("Post depreciation", "فرسودگی پوسٹ کریں")} ${asset.name}`} className="ms-auto text-xs underline" onClick={() => onDepreciate(asset)}>
              {L("Post depreciation", "فرسودگی پوسٹ کریں")}
            </button>
          </li>
        ))}
        {assets.length === 0 && <li className="text-ink-muted">{L("No fixed assets yet.", "ابھی کوئی مقررہ اثاثہ نہیں۔")}</li>}
      </ul>
    </section>
  );
}

