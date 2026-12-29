// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { type Account } from "../../core/accounts";


export function OpeningBalances({ chart, onPost }: {
  chart: Account[];
  onPost: (rows: { account: string; amount: string }[]) => void;
}) {
  const [rows, setRows] = useState([{ account: "", amount: "" }]);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Opening balances" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Opening balances")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Signed amounts: debit positive, credit negative. Difference posts to opening equity so the entry balances.
      </p>
      <div className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <AriaSelect label={`Opening account ${i + 1}`} value={row.account || "none"}
              onChange={(value) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, account: value === "none" ? "" : value } : r))}
              options={[{ value: "none", label: "Choose account" },
                ...chart.filter((a) => !a.archived).map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
            <label className="text-sm">Amount <input aria-label={`Opening amount ${i + 1}`} placeholder="Signed amount" value={row.amount}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
              className={`${inputCls} w-36`} /></label>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setRows((prev) => [...prev, { account: "", amount: "" }])}>Add row</button>
        <button disabled={!rows.some((r) => r.account && r.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onPost(rows)}>Post opening balances</button>
      </div>
    </section>
  );
}

