// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";


import { type InventoryItem } from "../../core/inventory";

import { searchSku } from "../../core/sku-search";

const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};

export function BarcodeSearchPanel({ items, currency, locale, onInvoice }: {
  items: InventoryItem[]; currency: CurrencyCode; locale: string;
  onInvoice: (item: InventoryItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [scanNote, setScanNote] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const results = searchSku(items, query);
  const scan = async () => {
    const Detector = (window as unknown as { BarcodeDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    } }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setScanNote("Camera barcode scanning is not supported in this browser. Type or paste the barcode, most scanners type it like a keyboard.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      const detector = new Detector();
      const codes = await detector.detect(video);
      stream.getTracks().forEach((t) => t.stop());
      if (codes[0]) setQuery(codes[0].rawValue);
      else setScanNote("No barcode seen. Try again closer, or type it.");
    } catch {
      setScanNote("Camera unavailable or permission denied. Type or paste the barcode.");
    }
  };
  return (
    <section aria-label="Barcode SKU search" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Barcode / SKU search")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Barcode / SKU <input aria-label="Barcode or SKU" placeholder="Scan or type barcode / SKU" value={query}
          autoComplete="off" onChange={(e) => setQuery(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-sm" /></label>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => void scan()}>
          Scan with camera
        </button>
      </div>
      {scanNote && <p className="mt-1 text-sm text-ink-muted">{scanNote}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {results.map((item) => (
          <li key={item.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">{item.quantity}{item.unit ? ` ${item.unit}` : ""} on hand</span>
            {item.salePriceMinor && <span className="money">{money(item.salePriceMinor)}</span>}
            <button aria-label={`Invoice one ${item.sku} ${item.name}`} className="ms-auto text-xs underline" disabled={!item.salePriceMinor} title={item.salePriceMinor ? undefined : "Set a sale price first"}
              onClick={() => onInvoice(item)}>Invoice one</button>
          </li>
        ))}
        {results.length === 0 && <li className="text-ink-muted">{query.trim() ? "No item matches that barcode or SKU." : "Type a barcode or SKU to search."}</li>}
      </ul>
    </section>
  );
}

export function PayslipPanel({ currency, locale, onPost }: {
  currency: CurrencyCode; locale: string;
  onPost: (employee: string, gross: string, tax: string, superAmt: string) => void;
}) {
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
  const minor = (v: string) => { const r = parseMoney(v || "0", currency); return r.ok ? r.amountMinor : 0n; };
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const addEmployee = () => {
    if (!employee.trim() || employees.includes(employee.trim())) return;
    const next = [...employees, employee.trim()];
    setEmployees(next);
  };
  return (
    <section aria-label="Employees and payslips" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Employees and payslips")}</h2>
      <div className="no-print mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label="Employee name" placeholder="Employee" value={employee} list="ledgink-employees"
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <datalist id="ledgink-employees">{employees.map((e) => <option key={e} value={e} />)}</datalist>
        <button disabled={!employee.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50" onClick={addEmployee}>Save employee</button>
        <label className="text-sm">Gross <input inputMode="decimal" autoComplete="off" aria-label="Payslip gross" placeholder="Gross" value={gross}
          onChange={(e) => setGross(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Tax <input inputMode="decimal" autoComplete="off" aria-label="Payslip tax withheld" placeholder="Tax withheld" value={tax}
          onChange={(e) => setTax(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">Super <input inputMode="decimal" autoComplete="off" aria-label="Payslip super" placeholder="Super" value={superAmt}
          onChange={(e) => setSuperAmt(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? "Hide payslip" : "Preview payslip"}</button>
        <button disabled={!employee.trim() || !gross.trim()}
          className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onPost(employee, gross, tax, superAmt)}>Post payroll</button>
        {open && <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => window.print()}>Print / save PDF</button>}
      </div>
      {employees.length > 0 && <p className="mt-1 text-sm text-ink-muted">Employees (this session only, names are not stored): {employees.join(", ")}</p>}
      {open && (
        <div role="dialog" className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink payslip</p>
            <button className="no-print rounded-md border border-hairline px-2 py-1 text-xs" onClick={() => setOpen(false)}>Close payslip</button>
          </div>
          <h3 className="mt-1 text-2xl font-semibold">{employee || "Employee"}</h3>
          <ul className="mt-3 space-y-1 text-sm">
            <li className="flex border-t border-hairline py-1">Gross pay <span className="money ms-auto">{money(minor(gross))}</span></li>
            <li className="flex border-t border-hairline py-1">Tax withheld <span className="money ms-auto">{money(minor(tax))}</span></li>
            <li className="flex border-t border-hairline py-1">Superannuation <span className="money ms-auto">{money(minor(superAmt))}</span></li>
            <li className="flex border-t border-hairline py-1 font-semibold">Net pay <span className="money ms-auto">{money(minor(gross) - minor(tax))} {currency}</span></li>
          </ul>
        </div>
      )}
    </section>
  );
}

