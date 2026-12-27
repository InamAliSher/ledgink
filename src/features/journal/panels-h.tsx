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

export function PeppolPanel({ documents }: { documents: Document[] }) {
  const [supplier, setSupplier] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const doc = documents.find((d) => d.kind === "invoice");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const checks = doc ? peppolReadiness(doc, supplier, supplierId, buyerId) : [];
  return (
    <section aria-label="Peppol readiness" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Peppol readiness check")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Peppol supplier name" placeholder="Supplier name" value={supplier}
          onChange={(e) => setSupplier(e.target.value)} className={inputCls} />
        <input aria-label="Supplier Peppol ID" placeholder="Supplier ID 0151:ABN" value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)} className={inputCls} />
        <input aria-label="Buyer Peppol ID" placeholder="Buyer ID scheme:value" value={buyerId}
          onChange={(e) => setBuyerId(e.target.value)} className={inputCls} />
      </div>
      {doc ? (
        <>
          <p className="mt-2 text-sm">Readiness for {doc.number}: <strong>{peppolScore(checks)}%</strong></p>
          <ul className="mt-1 space-y-1 text-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-x-2 border-t border-hairline py-1">
                <span className={c.ok ? "text-proof-ok" : "text-proof-bad"}>{c.ok ? "Ready" : "Missing"}</span>
                <span>{c.label}</span><span className="ms-auto text-ink-muted">{c.hint}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mt-2 text-sm text-ink-muted">Create an invoice first.</p>}
    </section>
  );
}


export function SaftPanel({ accounts, entries, currency }: {
  accounts: { code: string; name: string; role: string }[];
  entries: PostedEntry[]; currency: CurrencyCode;
}) {
  const download = () => {
    const blob = new Blob([saftXml(accounts as never, entries, "My books", currency)], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "ledgink-saft.xml"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="SAF-T export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("SAF-T export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Audit file with chart and {entries.length} posted entries. Country SAF-T variants differ; validate against your authority schema before filing.
      </p>
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent" onClick={download}>
        Download SAF-T XML
      </button>
    </section>
  );
}


export function ReceiptPanel({ onDraft }: {
  onDraft: (vendor: string, total: string, date: string) => void;
}) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const draft = parseReceiptText(text);
  const scanImage = async (file: File) => {
    const Detector = (window as unknown as { TextDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    } }).TextDetector;
    if (!Detector) {
      setNote("Local text detection is not supported in this browser. Paste OCR text from your phone scanner; nothing leaves this device either way.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const found = await new Detector().detect(bitmap);
      setText(found.map((f) => f.rawValue).join("\n"));
      setNote(found.length ? "Text read locally. Check vendor, date and total before drafting." : "No text found in image.");
    } catch {
      setNote("Could not read that image locally. Paste OCR text instead.");
    }
  };
  return (
    <section aria-label="Receipt OCR draft" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Receipt draft (local OCR)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Image stays on this device. Review every field; OCR guesses are never posted silently.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input type="file" accept="image/*" aria-label="Receipt image"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanImage(f); }} />
      </div>
      <textarea aria-label="Receipt OCR text" placeholder={"Vendor\nDate\nTOTAL 1,180.00"} value={text}
        onChange={(e) => setText(e.target.value)} rows={4}
        className="mt-2 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
      {note && <p className="mt-1 text-sm text-ink-muted">{note}</p>}
      <p className="mt-1 text-sm">
        Vendor <strong>{draft.vendor || "?"}</strong> · Date <strong>{draft.date || "?"}</strong> · Total <strong>{draft.total || "?"}</strong>
      </p>
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        disabled={!draft.vendor || !draft.total}
        onClick={() => onDraft(draft.vendor, draft.total, draft.date)}>Create bill draft</button>
    </section>
  );
}


export function CategorisePanel({ entries }: { entries: PostedEntry[] }) {
  const [description, setDescription] = useState("");
  const suggestion = suggestCategory(entries, description);
  return (
    <section aria-label="Categorise suggestions" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Categorise suggestion (no AI)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Word matching against your own posted history. Nothing leaves this device, no model involved.</p>
      <input aria-label="Bank description" placeholder="Bank line description" value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-2 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
      <p className="mt-2 text-sm">
        {description.trim()
          ? suggestion
            ? <>Suggested account <strong>{suggestion.account}</strong> (match score {suggestion.score})</>
            : "No suggestion from history yet. Categorise once and it learns the words."
          : "Type a bank description to see the suggestion."}
      </p>
    </section>
  );
}

