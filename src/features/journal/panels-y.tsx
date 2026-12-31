// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";






export function CompaniesPanel({ companies, active, onSwitch, onAdd, locale = "en-AU" }: {
  companies: string[]; active: string; locale?: string;
  onSwitch: (name: string) => void; onAdd: (name: string) => void;
}) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const [name, setName] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Companies", "کمپنیاں")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Companies")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Separate books per company on this device. Active:", "اس ڈیوائس پر ہر کمپنی کے الگ کھاتے۔ فعال:")} <strong>{active}</strong>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {companies.map((c) => (
          <button key={c} disabled={c === active}
            className="rounded-md border border-hairline px-3 py-1 text-sm disabled:font-semibold"
            onClick={() => onSwitch(c)}>{c}</button>
        ))}
        <label className="text-sm">{L("Company", "کمپنی")} <input aria-label={L("New company name", "نئی کمپنی کا نام")} placeholder={L("New company", "نئی کمپنی")} value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? L("Enter a name first", "پہلے نام لکھیں") : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onAdd(name)}>{L("Add company", "کمپنی شامل کریں")}</button>
      </div>
    </section>
  );
}

