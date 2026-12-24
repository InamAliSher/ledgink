// SPDX-License-Identifier: Apache-2.0
import { t, type Locale } from "../../i18n/catalog";
import { panelTitle } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { accountBalances, verifyChain, type PostedEntry } from "../../core/ledger";
import type { PastePreview } from "../../core/paste";
import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";
import { accountLedger, agedPayables, agedReceivables, balanceSheet, profitLoss, reportCsv, taxSummary, type ReportLine } from "../../core/reports";
import type { Account } from "../../core/accounts";
import {
  docBalance, docStatus, docTotal, type DocKind, type Document,
} from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import type { BankLine } from "../../core/bank";
import { accountBalances as balancesOf } from "../../core/ledger";
import { profitLoss as plOf } from "../../core/reports";
import { inventoryValue, marginPercent, type InventoryItem, stockHistory } from "../../core/inventory";
import { bookValue, monthlyDepreciation, type FixedAsset } from "../../core/assets";
import { budgetRows, type Budget } from "../../core/budgets";
import { projectTotals } from "../../core/projects";
import { roleLabel, type Role } from "../../core/roles";
import { activityCsv, auditCsv } from "../../core/audit-export";
import { categorisedCount, suggestAccount, type BankRule } from "../../core/bank-rules";
import { revaluations, type Revaluation } from "../../core/fx-revaluation";
import { cashflowForecast } from "../../core/cashflow";
import { documentMailto } from "../../core/email-draft";
import { overdueInvoices, reminderMailto } from "../../core/reminders";
import { amortisation, type LoanRow } from "../../core/loan";
import { dueRecurring, type RecurringInvoice } from "../../core/recurring";
import { isSafePaymentLink, paymentRequestText } from "../../core/payment-link";
import { statement } from "../../core/statements";
import { searchSku } from "../../core/sku-search";
import { accrue, leaveRemaining, takeLeave, type LeaveBalance } from "../../core/leave";
import { superGuarantee } from "../../core/super";
import { taxBoxes } from "../../core/tax-worksheet";
import { ublInvoice } from "../../core/ubl";
import { peppolReadiness, peppolScore } from "../../core/peppol";
import { saftXml } from "../../core/saft";
import { parseReceiptText } from "../../core/receipt";
import { suggestCategory } from "../../core/categorise";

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
        <input aria-label="Barcode or SKU" placeholder="Scan or type barcode / SKU" value={query}
          autoComplete="off" onChange={(e) => setQuery(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-sm" />
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => void scan()}>
          Scan with camera
        </button>
      </div>
      {scanNote && <p className="mt-1 text-sm text-ink-muted">{scanNote}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {results.map((item) => (
          <li key={item.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">{item.quantity} on hand</span>
            {item.salePriceMinor && <span className="money">{money(item.salePriceMinor)}</span>}
            <button className="ms-auto text-xs underline" disabled={!item.salePriceMinor}
              onClick={() => onInvoice(item)}>Invoice one</button>
          </li>
        ))}
        {results.length === 0 && <li className="text-ink-muted">No item matches that barcode or SKU.</li>}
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
  const money = (n: number) => formatMoney(BigInt(Math.round(n * 100)), currency, locale);
  const net = Number(gross || 0) - Number(tax || 0);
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
        <input aria-label="Employee name" placeholder="Employee" value={employee} list="ledgink-employees"
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <datalist id="ledgink-employees">{employees.map((e) => <option key={e} value={e} />)}</datalist>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={addEmployee}>Save employee</button>
        <input inputMode="decimal" autoComplete="off" aria-label="Payslip gross" placeholder="Gross" value={gross}
          onChange={(e) => setGross(e.target.value)} className={`${inputCls} w-28`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Payslip tax withheld" placeholder="Tax withheld" value={tax}
          onChange={(e) => setTax(e.target.value)} className={`${inputCls} w-32`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Payslip super" placeholder="Super" value={superAmt}
          onChange={(e) => setSuperAmt(e.target.value)} className={`${inputCls} w-28`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? "Hide payslip" : "Preview payslip"}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => onPost(employee, gross, tax, superAmt)}>Post payroll</button>
        {open && <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => window.print()}>Print / save PDF</button>}
      </div>
      {employees.length > 0 && <p className="mt-1 text-sm text-ink-muted">Employees (this session only, names are not stored): {employees.join(", ")}</p>}
      {open && (
        <div role="dialog" className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink payslip</p>
          <h3 className="mt-1 text-2xl font-semibold">{employee || "Employee"}</h3>
          <ul className="mt-3 space-y-1 text-sm">
            <li className="flex border-t border-hairline py-1">Gross pay <span className="money ms-auto">{money(Number(gross || 0))}</span></li>
            <li className="flex border-t border-hairline py-1">Tax withheld <span className="money ms-auto">{money(Number(tax || 0))}</span></li>
            <li className="flex border-t border-hairline py-1">Superannuation <span className="money ms-auto">{money(Number(superAmt || 0))}</span></li>
            <li className="flex border-t border-hairline py-1 font-semibold">Net pay <span className="money ms-auto">{money(net)} {currency}</span></li>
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
        <input aria-label="Leave employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <AriaSelect label="Leave type" value={type} onChange={setType}
          options={["Annual", "Personal", "Sick", "Long service"].map((t) => ({ value: t, label: t }))} />
        <input inputMode="decimal" autoComplete="off" aria-label="Leave hours" placeholder="Hours" value={hours}
          onChange={(e) => setHours(e.target.value)} className={`${inputCls} w-24`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => apply((b) => accrue(b, Number(hours)))}>Accrue</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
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


export function SuperPanel({ currency, locale, onPost }: {
  currency: CurrencyCode; locale: string;
  onPost: (employee: string, earnings: string, rate: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [earnings, setEarnings] = useState("");
  const [rate, setRate] = useState("12");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let amount = 0n;
  try { amount = superGuarantee(BigInt(Math.round(Number(earnings || 0) * 100)), Number(rate || 0)); } catch { amount = 0n; }
  return (
    <section aria-label="Super guarantee" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Super guarantee calculator")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Default 12% of qualifying earnings. Check the current rate and payday timing for your country; this is a calculator, not filing advice.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Super employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Qualifying earnings" placeholder="Qualifying earnings" value={earnings}
          onChange={(e) => setEarnings(e.target.value)} className={`${inputCls} w-44`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Super rate percent" placeholder="Rate %" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-24`} />
        <span className="self-center text-sm">Super <span className="money font-medium">{money(amount)}</span></span>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(employee, earnings, rate)}>Post super payable</button>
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
  const b = taxBoxes(entries, codes);
  const rows: [string, bigint][] = [
    [labels.sales, b.salesNetMinor], [labels.purchases, b.purchasesNetMinor],
    [labels.output, b.outputTaxMinor], [labels.input, b.inputTaxMinor],
    [labels.net, b.netTaxMinor],
  ];
  return (
    <section aria-label={title} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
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
  const invoices = documents.filter((d) => d.kind === "invoice");
  const download = (doc: Document) => {
    const blob = new Blob([ublInvoice(doc, pack, supplier || "My books", currency)], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${doc.number}.xml`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="E-invoice UBL export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("E-invoice UBL export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">UBL 2.1 Peppol BIS shape. Validate with your access point before sending; party IDs and tax scheme fields may be required.</p>
      <input aria-label="Supplier name" placeholder="Your business name" value={supplier}
        onChange={(e) => setSupplier(e.target.value)}
        className="mt-2 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
      <ul className="mt-2 space-y-1 text-sm">
        {invoices.map((d) => (
          <li key={d.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <button className="ms-auto text-xs underline" onClick={() => download(d)}>Download UBL XML</button>
          </li>
        ))}
        {invoices.length === 0 && <li className="text-ink-muted">No invoices yet.</li>}
      </ul>
    </section>
  );
}

