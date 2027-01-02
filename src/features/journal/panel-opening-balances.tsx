// SPDX-License-Identifier: Apache-2.0

import { fill, panelTitle, makeL } from "../../i18n/catalog";
import { formatNumber } from "../../core/dates";

import { useState } from "react";
import { appendRow, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { AriaSelect } from "../../ui/AriaSelect";

import { type Account } from "../../core/accounts";
import { uuidv7 } from "../../core/id";


export function OpeningBalances({ chart, onPost, locale = "en-AU" }: {
  chart: Account[]; locale?: string;
  onPost: (rows: { account: string; amount: string }[]) => void;
}) {
  const L = makeL(locale);
  const [rows, setRows] = useState([{ id: uuidv7(), account: "", amount: "" }]);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Opening balances")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Opening balances")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        {L("Signed amounts: debit positive, credit negative. Difference posts to opening equity so the entry balances.")}
      </p>
      <div className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <div key={row.id} className="flex flex-wrap gap-2">
            <AriaSelect locale={locale} label={fill(L("Opening account {line}"), { line: formatNumber(i + 1, locale) })} value={row.account || "none"}
              onChange={(value) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, account: value === "none" ? "" : value } : r))}
              options={[{ value: "none", label: L("Choose account") },
                ...chart.filter((a) => !a.archived).map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
            <label className="text-sm">{L("Amount")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={fill(L("Opening amount {line}"), { line: formatNumber(i + 1, locale) })} placeholder={L("Signed amount")} value={row.amount}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
              className={`${inputCls} w-36`} /></label>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button disabled={rows.length >= MAX_RENDERED_ROWS} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed"
          onClick={() => setRows((prev) => appendRow(prev, { id: uuidv7(), account: "", amount: "" }))}>{L("Add row")}</button>
        <button disabled={!rows.some((r) => r.account && r.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => onPost(rows.map(({ account, amount }) => ({ account, amount })))}>{L("Post opening balances")}</button>
      </div>
    </section>
  );
}

