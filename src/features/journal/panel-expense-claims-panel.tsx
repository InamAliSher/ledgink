// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";





export function ExpenseClaimsPanel({ chart, onClaim, onReimburse, locale = "en-AU" }: {
  locale?: string;
  chart: { code: string; name: string }[];
  onClaim: (employee: string, description: string, amount: string, account: string) => void;
  onReimburse: (employee: string, amount: string) => void;
}) {
  const L = makeL(locale);
  const [employee, setEmployee] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("5700 Travel and mileage");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Expense claims")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Expense claims")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Claim posts expense against Employee reimbursements. Reimburse pays it from bank.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Employee")} <input maxLength={200} aria-label={L("Claim employee")} placeholder={L("Employee")} value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Description")} <input maxLength={1000} aria-label={L("Claim description")} placeholder={L("Description")} value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Amount")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Claim amount")} placeholder={L("Amount")} value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} /></label>
        <AriaSelect locale={locale} label={L("Claim account")} value={account}
          onChange={setAccount}
          options={chart.filter((a) => a.code.startsWith("5")).map((a) =>
            ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))} />
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onClaim(employee, description, amount, account)}>{L("Post claim")}</button>
        <button disabled={!employee.trim() || !amount.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => onReimburse(employee, amount)}>{L("Reimburse")}</button>
      </div>
    </section>
  );
}

