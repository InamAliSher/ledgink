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

export function ChartImportPanel({ onImport }: { onImport: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <section aria-label="Chart import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import chart of accounts")}</h2>
      <p className="mt-1 text-sm text-ink-muted">CSV rows: code, name, optional role. Existing codes are skipped, never overwritten.</p>
      <textarea aria-label="Chart CSV" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"6100,Marketing,expense"}
        className="mt-2 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        onClick={() => onImport(text)}>Import accounts</button>
    </section>
  );
}


export function DemoSeedPanel({ hasEntries, onSeed }: {
  hasEntries: boolean; onSeed: () => void;
}) {
  return (
    <section aria-label="Demo data" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Demo data")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        One click adds demo contacts, items, an invoice, a bill and four posted entries.
        {hasEntries ? " Your books already have entries, so seeding is disabled to protect them. Add a new company first for a clean demo." : ""}
      </p>
      <button disabled={hasEntries}
        className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        onClick={onSeed}>Load demo data</button>
    </section>
  );
}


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
        <input aria-label="Claim employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <input aria-label="Claim description" placeholder="Description" value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Claim amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} />
        <AriaSelect label="Claim account" value={account}
          onChange={setAccount}
          options={chart.filter((a) => a.code.startsWith("5")).map((a) =>
            ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onClaim(employee, description, amount, account)}>Post claim</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => onReimburse(employee, amount)}>Reimburse</button>
      </div>
    </section>
  );
}


export function MileagePanel({ onPost }: {
  onPost: (employee: string, trip: string, km: string, rate: string) => void;
}) {
  const [employee, setEmployee] = useState("");
  const [trip, setTrip] = useState("");
  const [km, setKm] = useState("");
  const [rate, setRate] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Mileage log" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Mileage log")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Kilometres at your rate per km, posted as travel owed to the employee.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Mileage employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <input aria-label="Mileage trip" placeholder="Trip purpose" value={trip}
          onChange={(e) => setTrip(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Mileage kilometres" placeholder="Km" value={km}
          onChange={(e) => setKm(e.target.value)} className={`${inputCls} w-24`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Mileage rate per km" placeholder="Rate per km" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(employee, trip, km, rate)}>Post mileage</button>
      </div>
    </section>
  );
}


export function ReceivingPanel({ documents, pack, currency, locale, onReceive }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  onReceive: (doc: Document) => void;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const pos = documents.filter((d) => d.kind === "po");
  return (
    <section aria-label="Purchase order receiving" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Purchase order receiving")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Receiving posts inventory against accounts payable and converts the order to a bill draft.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {pos.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docTotal(d, pack))}</span>
            <button className="ms-auto text-xs underline" onClick={() => onReceive(d)}>Receive goods</button>
          </li>
        ))}
        {pos.length === 0 && <li className="text-ink-muted">No purchase orders. Create one in Documents.</li>}
      </ul>
    </section>
  );
}


export function PriceListPanel({ items, currency, locale, onSetPrice, onInvoice }: {
  items: InventoryItem[]; currency: CurrencyCode; locale: string;
  onSetPrice: (item: InventoryItem, price: string) => void;
  onInvoice: (item: InventoryItem) => void;
}) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label="Price list" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Price list")}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">cost <span className="money">{money(item.unitCostMinor)}</span></span>
            <span>price <span className="money">{item.salePriceMinor ? money(item.salePriceMinor) : "not set"}</span></span>
            {marginPercent(item) !== null && <span className="text-proof-ok">margin {marginPercent(item)}%</span>}
            <span className="ms-auto flex items-center gap-1">
              <input inputMode="decimal" autoComplete="off" aria-label={`Sale price ${item.sku}`} placeholder="Sale price"
                value={prices[item.id] ?? ""}
                onChange={(e) => setPrices((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" />
              <button className="text-xs underline" onClick={() => onSetPrice(item, prices[item.id] ?? "")}>Set price</button>
              <button className="text-xs underline" disabled={!item.salePriceMinor}
                onClick={() => onInvoice(item)}>Invoice one</button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">Add inventory items first.</li>}
      </ul>
    </section>
  );
}

