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

export function BankRulesPanel({ rules, lines, chart, onAdd, onRemove, onCreateDraft }: {
  rules: BankRule[]; lines: BankLine[]; chart: { code: string; name: string }[];
  onAdd: (contains: string, account: string) => void;
  onRemove: (id: string) => void;
  onCreateDraft: (line: BankLine, account: string) => void;
}) {
  const [contains, setContains] = useState("");
  const [account, setAccount] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const unmatched = lines.filter((l) => l.matchedEntrySeq === null);
  return (
    <section aria-label="Bank rules" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Bank rules")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Auto-categorise unmatched bank lines. {categorisedCount(lines, rules)} of {unmatched.length} unmatched lines match a rule.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Rule contains" placeholder="Description contains" value={contains}
          onChange={(e) => setContains(e.target.value)} className={inputCls} />
        <AriaSelect label="Rule account" value={account || "none"}
          onChange={(value) => setAccount(value === "none" ? "" : value)}
          options={[{ value: "none", label: "Account" },
            ...chart.map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onAdd(contains, account); setContains(""); }}>Add rule</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rules.map((r) => (
          <li key={r.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>“{r.contains}” → {r.account}</span>
            <button className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
          </li>
        ))}
        {unmatched.map((l) => {
          const suggested = suggestAccount(l, rules);
          return suggested ? (
            <li key={l.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{l.date} {l.description}</span>
              <span className="text-proof-ok">→ {suggested}</span>
              <button className="ms-auto text-xs underline" onClick={() => onCreateDraft(l, suggested)}>
                Create categorised draft
              </button>
            </li>
          ) : null;
        })}
      </ul>
    </section>
  );
}


export function FxRevaluationPanel({ documents, pack, currency, locale, onPost }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  onPost: (rows: Revaluation[], rate: string) => void;
}) {
  const [code, setCode] = useState("USD");
  const [rate, setRate] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const rows = rate ? revaluations(documents, pack, code.toUpperCase(), rate) : [];
  return (
    <section aria-label="FX revaluation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("FX revaluation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Revaluation currency" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${inputCls} w-24`} />
        <input inputMode="decimal" autoComplete="off" aria-label="New exchange rate" placeholder="New rate" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-32`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(rows, rate)}>Post revaluation</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.doc.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} {r.doc.contact}</span>
            <span className={r.diffMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              {r.diffMinor < 0n ? "loss" : "gain"} <span className="money">{money(r.diffMinor)}</span></span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Enter a new rate to preview open foreign documents.</li>}
      </ul>
    </section>
  );
}


export function CashflowPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const rows = cashflowForecast(documents, pack, new Date().toISOString().slice(0, 10));
  let running = 0n;
  return (
    <section aria-label="Cashflow forecast" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Cashflow forecast · next 4 weeks · in, out, net")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => { running += r.netMinor; return (
          <li key={r.label} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.label}</span>
            <span className="text-proof-ok">in <span className="money">{money(r.inMinor)}</span></span>
            <span className="text-proof-bad">out <span className="money">{money(r.outMinor)}</span></span>
            <span className="ms-auto">net <span className="money">{money(r.netMinor)}</span>
              {" "}· running <span className="money">{money(running)}</span></span>
          </li> ); })}
      </ul>
    </section>
  );
}


export function ImportJournalPanel({ onImport }: {
  onImport: (text: string) => void;
}) {
  const [text, setText] = useState("");
  return (
    <section aria-label="Import journal" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import from Xero or QuickBooks")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Paste a journal CSV export. It loads as a draft for review; nothing posts silently.
      </p>
      <textarea aria-label="Journal CSV" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder="Date,Account,Description,Debit,Credit"
        className="mt-2 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        onClick={() => onImport(text)}>Load as draft</button>
    </section>
  );
}


export function CompaniesPanel({ companies, active, onSwitch, onAdd }: {
  companies: string[]; active: string;
  onSwitch: (name: string) => void; onAdd: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Companies" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Companies")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Separate books per company on this device. Active: <strong>{active}</strong>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {companies.map((c) => (
          <button key={c} disabled={c === active}
            className="rounded-md border border-hairline px-3 py-1 text-sm disabled:font-semibold"
            onClick={() => onSwitch(c)}>{c}</button>
        ))}
        <input aria-label="New company name" placeholder="New company" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onAdd(name)}>Add company</button>
      </div>
    </section>
  );
}


export function RemindersPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const rows = overdueInvoices(documents, pack, new Date().toISOString().slice(0, 10));
  return (
    <section aria-label="Invoice reminders" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Invoice reminders")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.doc.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} · {r.doc.contact}</span>
            <span className="text-proof-bad">{r.daysOverdue} days overdue</span>
            <span className="money">{money(r.balanceMinor)}</span>
            <a className="ms-auto text-xs underline" href={reminderMailto(r, currency, locale)}>
              Send reminder draft
            </a>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Nothing overdue. </li>}
      </ul>
    </section>
  );
}

