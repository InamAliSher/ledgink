// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { type InventoryItem } from "../../core/inventory";

import { searchSku } from "../../core/sku-search";
import { accrue, leaveRemaining, takeLeave, type LeaveBalance } from "../../core/leave";
import { superGuarantee } from "../../core/super";
import { payrollTerms } from "../../core/payroll";
import { taxBoxes } from "../../core/tax-worksheet";
import { ublInvoice } from "../../core/ubl";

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

export function LeavePanel() {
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
    <section aria-label="Leave balances" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Leave balances")}</h2>
      <p className="mt-1 text-sm text-ink-muted">This session only. Employee names are not stored.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label="Leave employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <AriaSelect label="Leave type" value={type} onChange={setType}
          options={["Annual", "Personal", "Sick", "Long service"].map((t) => ({ value: t, label: t }))} />
        <label className="text-sm">Hours <input inputMode="decimal" autoComplete="off" aria-label="Leave hours" placeholder="Hours" value={hours}
          onChange={(e) => setHours(e.target.value)} className={`${inputCls} w-24`} /></label>
        <button disabled={!employee.trim() || !hours.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => apply((b) => accrue(b, Number(hours)))}>Accrue</button>
        <button disabled={!employee.trim() || !hours.trim()}
          className="rounded-md border border-hairline px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => apply((b) => takeLeave(b, Number(hours)))}>Take leave</button>
      </div>
      {note && <p className="mt-1 text-sm text-ink-muted">{note}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {balances.map((b) => (
          <li key={`${b.employee}-${b.type}`} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{b.employee} · {b.type}</span>
            <span className="text-ink-muted">accrued {b.accruedHours}h · taken {b.takenHours}h</span>
            <span className="ms-auto font-medium">{leaveRemaining(b)}h remaining</span>
          </li>
        ))}
        {balances.length === 0 && <li className="text-ink-muted">No leave balances yet.</li>}
      </ul>
    </section>
  );
}

export function SuperPanel({ currency, locale, country, onPost }: {
  currency: CurrencyCode; locale: string; country: string;
  onPost: (employee: string, earnings: string, rate: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [earnings, setEarnings] = useState("");
  const [rate, setRate] = useState("12");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const term = payrollTerms(country).contribution;
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let amount = 0n;
  try { const parsed = parseMoney(earnings || "0", currency);
    amount = parsed.ok ? superGuarantee(parsed.amountMinor, Number(rate || 0)) : 0n; } catch { amount = 0n; }
  return (
    <section aria-label={`${term} calculator`} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle(`${term} calculator`)}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Default 12% of qualifying earnings. Check the current rate and payday timing for your country; this is a calculator, not filing advice.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Employee <input aria-label={`${term} employee`} placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Earnings <input inputMode="decimal" autoComplete="off" aria-label="Qualifying earnings" placeholder="Qualifying earnings" value={earnings}
          onChange={(e) => setEarnings(e.target.value)} className={`${inputCls} w-44`} /></label>
        <label className="text-sm">Rate % <input inputMode="decimal" autoComplete="off" aria-label={`${term} rate percent`} placeholder="Rate %" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-24`} /></label>
        <span className="self-center text-sm">{term}{" "}<span className="money font-medium">{money(amount)}</span></span>
        <button disabled={!employee.trim() || !earnings.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => onPost(employee, earnings, rate)}>Post {term} payable</button>
      </div>
    </section>
  );
}

export function TaxWorksheetPanel({ entries, currency, locale, title, codes, labels, note }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  title: string; codes: string[]; note: string;
  labels: { sales: string; purchases: string; output: string; input: string; net: string };
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalidRange = Boolean(from && to && from > to);
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const b = taxBoxes(entries, codes, from, to);
  const rows: [string, bigint][] = [
    [labels.sales, b.salesNetMinor], [labels.purchases, b.purchasesNetMinor],
    [labels.output, b.outputTaxMinor], [labels.input, b.inputTaxMinor],
    [labels.net, b.netTaxMinor],
  ];
  return (
    <section aria-label={title} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <label>From <input type="date" aria-label={`${title} from date`} value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>To <input type="date" aria-label={`${title} to date`} value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>All dates</button>}
        <span className="self-center text-ink-muted">{inPeriod.length} posted entries in period</span>
      </div>
      {invalidRange && <p className="mt-1 text-sm text-warning">From date is after To date, so no entries match.</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex border-t border-hairline py-1">
            <span>{label}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UblPanel({ documents, pack, currency }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode;
}) {
  const [supplier, setSupplier] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const invoices = documents.filter((d) => d.kind === "invoice");
  const download = (doc: Document) => {
    const blob = new Blob([ublInvoice(doc, pack, supplier || "My books", currency, { supplierId: supplierId || undefined, buyerId: buyerId || undefined })], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${doc.number}.xml`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="E-invoice UBL export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("E-invoice UBL export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">UBL 2.1 Peppol BIS shape. Validate with your access point before sending; party IDs and tax scheme fields may be required.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Business <input aria-label="Supplier name" placeholder="Your business name" value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">Supplier ID <input aria-label="Supplier party ID" placeholder="Supplier ID scheme:value" value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">Buyer ID <input aria-label="Buyer party ID" placeholder="Buyer ID scheme:value" value={buyerId}
          onChange={(e) => setBuyerId(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      </div>
      {(!supplierId.trim() || !buyerId.trim()) && (
        <p className="mt-2 text-sm text-ink-muted">Party IDs are blank. The XML will omit endpoint IDs until you add scheme:value IDs above.</p>
      )}
      <ul className="mt-2 space-y-1 text-sm">
        {invoices.map((d) => (
          <li key={d.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <button aria-label={`Download UBL XML ${d.number}`} className="ms-auto text-xs underline" onClick={() => download(d)}>Download UBL XML</button>
          </li>
        ))}
        {invoices.length === 0 && <li className="text-ink-muted">No invoices yet.</li>}
      </ul>
    </section>
  );
}

