// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";





export function MileagePanel({ onPost, locale = "en-AU" }: {
  locale?: string;
  onPost: (employee: string, trip: string, km: string, rate: string) => void;
}) {
  const L = makeL(locale);
  const [employee, setEmployee] = useState("");
  const [trip, setTrip] = useState("");
  const [km, setKm] = useState("");
  const [rate, setRate] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Mileage log")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Mileage log")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Kilometres at your rate per km, posted as travel owed to the employee.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Employee")} <input maxLength={200} aria-label={L("Mileage employee")} placeholder={L("Employee")} value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Trip")} <input maxLength={1000} aria-label={L("Mileage trip")} placeholder={L("Trip purpose")} value={trip}
          onChange={(e) => setTrip(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Km")} <input maxLength={1000} inputMode="decimal" autoComplete="off" aria-label={L("Mileage kilometres")} placeholder={L("Km")} value={km}
          onChange={(e) => setKm(e.target.value)} className={`${inputCls} w-24`} /></label>
        <label className="text-sm">{L("Rate")} <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Mileage rate per km")} placeholder={L("Rate per km")} value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button disabled={!employee.trim() || !km.trim() || !rate.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(employee, trip, km, rate)}>{L("Post mileage")}</button>
      </div>
    </section>
  );
}

