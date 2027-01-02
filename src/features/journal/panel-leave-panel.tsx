// SPDX-License-Identifier: Apache-2.0

import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, localiseMessage, panelTitle, makeL } from "../../i18n/catalog";
import { formatUnit } from "../../core/dates";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";



import { accrue, leaveRemaining, takeLeave, type LeaveBalance } from "../../core/leave";
import { parseDecimal } from "../../core/decimal";

const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};


export function LeavePanel({ locale = "en-AU" }: { locale?: string } = {}) {
  const L = makeL(locale);
  // Leave balances carry employee names: memory only, never stored.
  const [balances, setBalances] = useState<LeaveBalance[]>(() => {
    try { localStorage.removeItem(companyKey("leave")); } catch { /* ignore */ }
    return [];
  });
  const [employee, setEmployee] = useState("");
  const [type, setType] = useState("Annual");
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const save = (next: LeaveBalance[]) => { setBalances(next); };
  const apply = (fn: (b: LeaveBalance) => LeaveBalance) => {
    try {
      const existing = balances.find((b) => b.employee === employee.trim() && b.type === type)
        ?? { employee: employee.trim(), type, accruedHours: 0, takenHours: 0 };
      if (!existing.employee) throw new Error("Employee required");
      const updated = fn(existing);
      save([...balances.filter((b) => !(b.employee === updated.employee && b.type === updated.type)), updated]);
      setNote(`${updated.employee} ${updated.type}: ${leaveRemaining(updated)} hours remaining`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Leave refused");
    }
  };
  return (
    <section aria-label={L("Leave balances")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Leave balances")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("This session only. Employee names are not stored.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Employee")} <input maxLength={200} aria-label={L("Leave employee")} placeholder={L("Employee")} value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <AriaSelect locale={locale} label={L("Leave type")} value={type} onChange={setType}
          options={["Annual", "Personal", "Sick", "Long service"].map((t) => ({ value: t, label: L(t) }))} />
        <label className="text-sm">{L("Hours")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Leave hours")} placeholder={L("Hours")} value={hours}
          onChange={(e) => setHours(e.target.value)} className={`${inputCls} w-24`} /></label>
        <button disabled={!employee.trim() || !hours.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => apply((b) => accrue(b, parseDecimal(hours, locale) ?? Number.NaN))}>{L("Accrue")}</button>
        <button disabled={!employee.trim() || !hours.trim()}
          className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed"
          onClick={() => apply((b) => takeLeave(b, parseDecimal(hours, locale) ?? Number.NaN))}>{L("Take leave")}</button>
      </div>
      {note && <p className="mt-1 text-sm text-ink-muted">{localiseMessage(locale, note)}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {capList(balances).visible.map((b) => (
          <li key={`${b.employee}-${b.type}`} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{b.employee} · {L(b.type)}</span>
            <span className="text-ink-muted">{fill(L("accrued {accrued} · taken {taken}"), { accrued: formatUnit(b.accruedHours, "hour", locale), taken: formatUnit(b.takenHours, "hour", locale) })}</span>
            <span className="ms-auto font-medium">{fill(L("{hours} remaining"), { hours: formatUnit(leaveRemaining(b), "hour", locale) })}</span>
          </li>
        ))}
        {balances.length === 0 && <li className="text-ink-muted">{L("No leave balances yet.")}</li>}
      </ul>
      <ListCapNote capped={capList(balances)} locale={locale} />
    </section>
  );
}

