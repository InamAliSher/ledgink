// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";






export function CompaniesPanel({ companies, active, onSwitch, onAdd }: {
  companies: string[]; active: string;
  onSwitch: (name: string) => void; onAdd: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Companies" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Companies")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Separate books per company on this device. Active: <strong>{active}</strong>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {companies.map((c) => (
          <button key={c} disabled={c === active}
            className="rounded-md border border-hairline px-3 py-1 text-sm disabled:font-semibold"
            onClick={() => onSwitch(c)}>{c}</button>
        ))}
        <label className="text-sm">Company <input aria-label="New company name" placeholder="New company" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? "Enter a name first" : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onAdd(name)}>Add company</button>
      </div>
    </section>
  );
}

