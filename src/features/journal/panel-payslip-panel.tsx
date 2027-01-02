// SPDX-License-Identifier: Apache-2.0
import { TrapDialog } from "../../ui/TrapDialog";
import { boundedSuggestions, capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";

import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";
import { formatList } from "../../core/dates";

import { useState } from "react";




const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};


export function PayslipPanel({ currency, locale, onPost }: {
  currency: CurrencyCode; locale: string;
  onPost: (employee: string, gross: string, tax: string, superAmt: string) => void;
}) {
  const L = makeL(locale);
  // Employee names are sensitive: memory only, never localStorage.
  // Purge any names stored by older versions.
  const [employees, setEmployees] = useState<string[]>(() => {
    try { localStorage.removeItem(companyKey("employees")); } catch { /* ignore */ }
    return [];
  });
  const [employee, setEmployee] = useState("");
  const [gross, setGross] = useState("");
  const [tax, setTax] = useState("");
  const [superAmt, setSuperAmt] = useState("");
  const [open, setOpen] = useState(false);
  const minor = (v: string) => { const r = parseMoney(v || "0", currency, locale); return r.ok ? r.amountMinor : 0n; };
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const addEmployee = () => {
    if (!employee.trim() || employees.includes(employee.trim())) return;
    const next = [...employees, employee.trim()];
    setEmployees(next);
  };
  return (
    <section aria-label={L("Employees and payslips")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Employees and payslips")}</h2>
      <div className="no-print mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Employee")} <input maxLength={200} aria-label={L("Employee name")} placeholder={L("Employee")} value={employee} list="ledgink-employees"
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <datalist id="ledgink-employees">{boundedSuggestions(employees, employee).visible.map((e) => <option key={e} value={e} />)}</datalist>
        <button disabled={!employee.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed" onClick={addEmployee}>{L("Save employee")}</button>
        <label className="text-sm">{L("Gross")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Payslip gross")} placeholder={L("Gross")} value={gross}
          onChange={(e) => setGross(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">{L("Tax")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Payslip tax withheld")} placeholder={L("Tax withheld")} value={tax}
          onChange={(e) => setTax(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">{L("Super")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Payslip super")} placeholder={L("Super")} value={superAmt}
          onChange={(e) => setSuperAmt(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? L("Hide payslip") : L("Preview payslip")}</button>
        <button disabled={!employee.trim() || !gross.trim()}
          className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed"
          onClick={() => onPost(employee, gross, tax, superAmt)}>{L("Post payroll")}</button>
        {open && <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => window.print()}>{L("Print / save PDF")}</button>}
      </div>
      {employees.length > 0 && <><p className="mt-1 text-sm text-ink-muted">{fill(L("Employees (this session only, names are not stored): {names}"), { names: formatList(capList(employees).visible, locale) })}</p><ListCapNote capped={capList(employees)} locale={locale} /></>}
      {open && (
        <TrapDialog label={L("Payslip")} onClose={() => setOpen(false)} className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{L("Ledgink payslip")}</p>
            <button className="no-print rounded-md border border-hairline px-2 py-1 text-xs" onClick={() => setOpen(false)}>{L("Close payslip")}</button>
          </div>
          <h3 className="mt-1 text-2xl font-semibold">{employee || L("Employee")}</h3>
          <ul className="mt-3 space-y-1 text-sm">
            <li className="flex border-t border-hairline py-1">{L("Gross pay")}<span className="money ms-auto">{money(minor(gross))}</span></li>
            <li className="flex border-t border-hairline py-1">{L("Tax withheld")}<span className="money ms-auto">{money(minor(tax))}</span></li>
            <li className="flex border-t border-hairline py-1">{L("Superannuation")}<span className="money ms-auto">{money(minor(superAmt))}</span></li>
            <li className="flex border-t border-hairline py-1 font-semibold">{L("Net pay")}<span className="money ms-auto">{money(minor(gross) - minor(tax))} {currency}</span></li>
          </ul>
        </TrapDialog>
      )}
    </section>
  );
}

