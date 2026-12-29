// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";





export function ExpenseClaimsPanel({ chart, onClaim, onReimburse }: {
  chart: { code: string; name: string }[];
  onClaim: (employee: string, description: string, amount: string, account: string) => void;
  onReimburse: (employee: string, amount: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("5700 Travel and mileage");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Expense claims" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Expense claims")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Claim posts expense against Employee reimbursements. Reimburse pays it from bank.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label="Claim employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Description <input aria-label="Claim description" placeholder="Description" value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Amount <input inputMode="decimal" autoComplete="off" aria-label="Claim amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} /></label>
        <AriaSelect label="Claim account" value={account}
          onChange={setAccount}
          options={chart.filter((a) => a.code.startsWith("5")).map((a) =>
            ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))} />
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => onClaim(employee, description, amount, account)}>Post claim</button>
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50"
          onClick={() => onReimburse(employee, amount)}>Reimburse</button>
      </div>
    </section>
  );
}

