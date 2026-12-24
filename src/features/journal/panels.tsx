// SPDX-License-Identifier: Apache-2.0
// Journal panels: posted entries, paste preview, trial balance,
// shortcut help and the pinned proof bar. Split from JournalScreen
// in the top-notch audit so the grid component stays focused.
import { t, type Locale } from "../../i18n/catalog";
import { panelTitle } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { accountBalances, verifyChain, type PostedEntry } from "../../core/ledger";
import type { PastePreview } from "../../core/paste";

export function PostedEntries({ entries, currency, locale, chainResult, setChainResult, onReverse }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  chainResult: string; setChainResult: (v: string) => void;
  onReverse: (entry: PostedEntry) => void;
}) {
  const [query, setQuery] = useState("");
  if (!entries.length) return null;
  const q = query.trim().toLowerCase();
  const visible = q ? entries.filter((e) =>
    e.date.includes(q) || String(e.seq) === q ||
    e.lines.some((l) => l.account.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))) : entries;
  return (
        <section aria-label="Posted entries" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold">{panelTitle("Posted entries")}</h2>
            <button className="text-xs underline" onClick={() => {
              void verifyChain(entries).then((r) =>
                setChainResult(r.ok ? `Chain verified: ${entries.length} entries, hashes link` : `Chain broken at entry ${r.brokenAtSeq}`));
            }}>Verify hash chain</button>
            {chainResult && <span className="text-xs text-proof-ok">{chainResult}</span>}
            <input aria-label="Search posted entries" placeholder="Search account, description, date"
              value={query} onChange={(e) => setQuery(e.target.value)}
              className="ms-auto rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {visible.map((entry) => (
              <li key={entry.seq} className="flex flex-wrap items-center gap-x-3">
                <span className="font-mono">#{entry.seq}</span>
                <span className="text-ink-muted">{entry.date}</span>
                <span>{entry.lines[0]?.account} · {entry.lines.length} lines</span>
                {entry.reversesSeq && <span className="text-ink-muted">reverses #{entry.reversesSeq}</span>}
                {(entry.attachments?.length ?? 0) > 0 && <span className="text-ink-muted">{entry.attachments.length} attachment{entry.attachments.length > 1 ? "s" : ""}</span>}
                <span className="money">{formatMoney(proofTotals(entry.lines).debit, currency, locale)}</span>
                <span className="font-mono text-xs text-ink-muted" title={entry.hash}>{entry.hash.slice(0, 12)}…</span>
                <button className="ms-auto text-xs underline" onClick={() => onReverse(entry)}>Reverse</button>
              </li>
            ))}
          </ul>
          {visible.length === 0 && <p className="mt-2 text-sm text-ink-muted">No entries match.</p>}
          <p className="mt-2 text-xs text-ink-muted">Posted entries never edit. Corrections post as reversals, and every hash links to the one before it.</p>
        </section>
  );
}

export function PasteDialog({ preview, startRow, currency, locale, confirmErrors, onApply, onCancel }: {
  preview: PastePreview; startRow: number; currency: CurrencyCode; locale: string;
  confirmErrors: boolean; onApply: () => void; onCancel: () => void;
}) {
  const pastePreview = preview;
  const pasteConfirmErrors = confirmErrors;
  const focus = { r: startRow };
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={onCancel}>
          <div role="dialog" aria-label="Paste preview" className="max-h-[85dvh] w-[min(42rem,calc(100vw-2rem))] overflow-auto rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Paste preview</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {pastePreview.rows.length} rows from row {focus.r + 1}.
              {pastePreview.errorCount ? ` ${pastePreview.errorCount} cell errors, shown below. Nothing applies until you confirm.` : " No errors."}
            </p>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-start text-xs text-ink-muted"><th>Account</th><th>Description</th><th>Tax</th><th className="text-end">Debit</th><th className="text-end">Credit</th></tr></thead>
              <tbody>
                {pastePreview.rows.map((row, i) => (
                  <tr key={i} className="border-t border-hairline">
                    <td>{row.account}</td><td>{row.description}</td><td>{row.taxCode}</td>
                    <td className="money">{row.debit ? formatMoney(row.debit, currency, locale) : ""}</td>
                    <td className="money">{row.credit ? formatMoney(row.credit, currency, locale) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pastePreview.rows.flatMap((r) => r.errors).map((err, i) => (
              <p key={i} className="mt-1 text-sm text-proof-bad">{err}</p>
            ))}
            <div className="mt-4 flex gap-2">
              <button autoFocus className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
onClick={onApply}>{pastePreview.errorCount > 0 && !pasteConfirmErrors ? `Apply with ${pastePreview.errorCount} errors?` : "Apply paste"}</button>
              <button className="rounded-md border border-hairline px-3 py-1" onClick={onCancel}>Cancel</button>
            </div>
          </div>
        </div>
  );
}

export function TrialBalance({ entries, currency, locale }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
}) {
  if (!entries.length) return null;
  return (

      
        <section aria-label="Trial balance" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">Trial balance <span className="font-normal text-ink-muted">from posted entries</span></h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...accountBalances(entries)].sort(([a], [b]) => a.localeCompare(b)).map(([account, balance]) => (
              <li key={account} className="flex items-center gap-3">
                <span>{account}</span>
                <span className="money ms-auto">{balance < 0n ? `(${formatMoney(-balance, currency, locale)})` : formatMoney(balance, currency, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
            Debits equal credits across the ledger:{" "}
            {[...accountBalances(entries).values()].reduce((n, b) => n + b, 0n) === 0n ? "yes, net zero" : "NO, investigate"}
          </p>
        </section>
  );
}

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const setHelp = (_v: boolean) => onClose();
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <div role="dialog" aria-label="Keyboard shortcuts" className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Keyboard shortcuts</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Arrows / Tab", "Move between cells"], ["Type / Enter / F2", "Edit cell"], ["Enter (editing)", "Commit, move down"], ["Tab (editing)", "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["Alt+T", "Add tax lines from pack"], ["Ctrl+V", "Paste rows with preview"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Delete", "Clear cell"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="font-mono text-xs">{k}</dt><dd className="text-ink-muted">{v}</dd></div>
              ))}
            </dl>
            <button autoFocus className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setHelp(false)}>Close</button>
          </div>
        </div>
  );
}


const companyKey = (name: string) => {
  const active = localStorage.getItem("ledgink.activeCompany") ?? "My books";
  return active === "My books" ? `ledgink.${name}` : `ledgink.${name}.${active.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
};

export function ProofBar({ totals, currency, locale, valid, statusLabel = "Draft · Local" }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: Locale; valid: boolean; statusLabel?: string;
}) {
  return (
    <div aria-live="polite" className="sticky bottom-3 z-10 mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3 shadow-md">
      <>
        {totals.balanced && (
          <span key="trace" aria-hidden className="trace-anim absolute inset-x-0 top-0 h-0.5 origin-left bg-proof-ok rtl:origin-right" />
        )}
      </>
      <span className="text-sm">{t(locale, "debit")} <strong className="money">{formatMoney(totals.debit, currency, locale)}</strong></span>
      <span className="text-sm">{t(locale, "credit")} <strong className="money">{formatMoney(totals.credit, currency, locale)}</strong></span>
      <span className="text-sm">{t(locale, "difference")} <strong className="money">{formatMoney(totals.difference, currency, locale)}</strong></span>
      <span className={`ms-auto inline-flex items-center gap-1.5 text-sm font-medium ${totals.balanced ? "text-proof-ok" : "text-proof-bad"}`}>
        {totals.balanced ? `✓ ${t(locale, "balanced")}` : `✕ ${t(locale, "unbalanced")}`}
      </span>
      <span className="text-xs text-ink-muted">{valid ? "Valid" : "Needs attention"} · {statusLabel}</span>
    </div>
  );
}

import { useState } from "react";
import { accountLedger, agedPayables, agedReceivables, balanceSheet, profitLoss, reportCsv, taxSummary, type ReportLine } from "../../core/reports";
import type { Account } from "../../core/accounts";

function ReportRows({ lines, currency, locale }: {
  lines: ReportLine[]; currency: CurrencyCode; locale: string;
}) {
  return (
    <ul className="mt-1 space-y-1 text-sm">
      {lines.map((l) => (
        <li key={l.account} className="flex items-center gap-3">
          <span>{l.account}</span>
          <span className="money ms-auto">{formatMoney(l.amount, currency, locale)}</span>
        </li>
      ))}
      {lines.length === 0 && <li className="text-ink-muted">None</li>}
    </ul>
  );
}

export function Reports({ entries, chart, currency, locale, documents, pack, today }: {
  entries: PostedEntry[]; chart: Account[]; currency: CurrencyCode; locale: string;
  documents: Document[]; pack: CountryPack; today: string;
}) {
  const [ledgerAccount, setLedgerAccount] = useState<string | null>(null);
  if (!entries.length) return null;
  const pl = profitLoss(entries, chart);
  const bs = balanceSheet(entries, chart);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label="Reports" className="mt-4 grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Profit and loss")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Income</h3>
        <ReportRows lines={pl.income} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Expenses</h3>
        <ReportRows lines={pl.expenses} currency={currency} locale={locale} />
        <p className="mt-2 flex border-t border-hairline pt-2 text-sm font-semibold">
          Net profit <span className="money ms-auto">{money(pl.netProfit)}</span>
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Balance sheet")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Assets</h3>
        <ReportRows lines={bs.assets} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Liabilities</h3>
        <ReportRows lines={bs.liabilities} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">Equity</h3>
        <ReportRows lines={bs.equity} currency={currency} locale={locale} />
        <p className="mt-2 flex text-sm">
          Retained earnings (net profit) <span className="money ms-auto">{money(bs.retainedEarnings)}</span>
        </p>
        <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
          {bs.balances ? "Balance sheet balances." : "Balance sheet does not balance. Investigate."}
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Aged receivables")}</h2>
        {(() => { const a = agedReceivables(documents, pack, today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{label}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">Aged payables</h2>
        {(() => { const a = agedPayables(documents, pack, today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{label}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">Tax summary</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {taxSummary(entries).map((row) => (
            <li key={row.code} className="flex gap-3">
              <span className="font-mono">{row.code}</span>
              <span className="text-ink-muted">net <span className="money">{money(row.net)}</span></span>
              <span className="ms-auto">tax <span className="money">{money(row.tax)}</span></span>
            </li>
          ))}
          {taxSummary(entries).length === 0 && <li className="text-ink-muted">No coded tax lines yet.</li>}
        </ul>
        <button className="mt-3 text-xs underline" onClick={() => {
          const csv = reportCsv([...balancesOf(entries)].map(([account, amount]) => ({ account, amount })), 2);
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
          const a = document.createElement("a");
          a.href = url; a.download = "ledgink-trial-balance.csv"; a.click();
          URL.revokeObjectURL(url);
        }}>Download trial balance CSV</button>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3 md:col-span-2">
        <h2 className="text-sm font-semibold">{panelTitle("Account ledger")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...accountBalances(entries).keys()].sort().map((account) => (
            <button key={account} onClick={() => setLedgerAccount(account)}
              aria-pressed={ledgerAccount === account}
              className={`rounded-md border border-hairline px-2 py-0.5 text-xs hover:bg-accent-soft ${ledgerAccount === account ? "bg-accent-soft font-medium" : ""}`}>
              {account}
            </button>
          ))}
        </div>
        {ledgerAccount && (
          <div role="dialog" aria-label={`Account drill ${ledgerAccount}`}
            className="fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">{ledgerAccount}</h3>
              <button className="ms-auto text-sm underline" onClick={() => setLedgerAccount("")}>Close</button>
            </div>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-start text-xs text-ink-muted">
              <th>Entry</th><th>Date</th><th>Description</th>
              <th className="text-end">Debit</th><th className="text-end">Credit</th><th className="text-end">Balance</th>
            </tr></thead>
            <tbody>
              {accountLedger(entries, ledgerAccount).map((row, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="font-mono">#{row.seq}</td><td>{row.date}</td><td>{row.description}</td>
                  <td className="money">{row.debit ? money(row.debit) : ""}</td>
                  <td className="money">{row.credit ? money(row.credit) : ""}</td>
                  <td className="money">{money(row.running)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </section>
  );
}

import {
  docBalance, docStatus, docTotal, type DocKind, type Document,
} from "../../core/documents";
import type { CountryPack } from "../../core/tax";

export function Documents({ documents, pack, currency, locale, contacts, onCreate, onPost, onPay, onCreditNote, onVoidDraft, onConvert }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  contacts: string[];
  onCreate: (kind: DocKind, contact: string, lines: { description: string; amount: string; taxCode: string }[], docCurrency: string, rate: string) => void;
  onPost: (doc: Document) => void;
  onCreditNote: (doc: Document) => void;
  onConvert: (doc: Document) => void;
  onVoidDraft: (doc: Document) => void;
  onPay: (doc: Document, amount: string, payRate?: string) => void;
}) {
  const [kind, setKind] = useState<DocKind>("invoice");
  const [contact, setContact] = useState("");
  const [docLines, setDocLines] = useState([{ description: "", amount: "", taxCode: "" }]);
  const [payAmounts, setPayAmounts] = useState<Record<string, string>>({});
  const [payRates, setPayRates] = useState<Record<string, string>>({});
  const [printing, setPrinting] = useState<Document | null>(null);
  const [docCurrency, setDocCurrency] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [docSearch, setDocSearch] = useState("");
  const visibleDocs = documents.filter((doc) =>
    (statusTab === "all" || docStatus(doc, pack) === statusTab)
    && (!docSearch || `${doc.number} ${doc.contact}`.toLowerCase().includes(docSearch.toLowerCase())));
  const [rate, setRate] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Invoices and bills" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Invoices and bills")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label="Document kind" value={kind} onChange={(e) => setKind(e.target.value as DocKind)} className={inputCls}>
          <option value="invoice">Invoice</option>
          <option value="bill">Bill</option>
          <option value="quote">Quote</option>
          <option value="so">Sales order</option>
          <option value="po">Purchase order</option>
        </select>
        <label className="text-xs text-ink-muted">Contact <input aria-label="Contact" placeholder="Contact" value={contact} list="ledgink-contacts"
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
        <datalist id="ledgink-contacts">{contacts.map((c) => <option key={c} value={c} />)}</datalist>
        {docLines.map((line, i) => (
          <span key={i} className="flex flex-wrap gap-2">
            <input aria-label={i === 0 ? "Document description" : `Document description ${i + 1}`}
              placeholder="Description" value={line.description}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, description: e.target.value } : l))}
              className={inputCls} />
            <input aria-label={i === 0 ? "Document amount" : `Document amount ${i + 1}`}
              placeholder="Amount (net)" value={line.amount}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, amount: e.target.value } : l))}
              className={`${inputCls} w-32`} />
            <select aria-label={i === 0 ? "Document tax code" : `Document tax code ${i + 1}`}
              value={line.taxCode}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, taxCode: e.target.value } : l))}
              className={inputCls}>
              <option value="">No tax</option>
              {pack.codes.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </span>
        ))}
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setDocLines((prev) => [...prev, { description: "", amount: "", taxCode: "" }])}>
          Add line
        </button>
        <input aria-label="Document currency" placeholder="Currency (blank = base)" value={docCurrency}
          onChange={(e) => setDocCurrency(e.target.value.toUpperCase())} className={`${inputCls} w-36`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Exchange rate" placeholder="Rate to base" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onCreate(kind, contact, docLines, docCurrency, rate); setDocLines([{ description: "", amount: "", taxCode: "" }]); }}>
          Add {kind}
        </button>
      </div>
      <div aria-label="Live preview" className="mt-4 max-w-md rounded-lg border border-hairline bg-paper px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{kind} preview</p>
        <p className="mt-2 text-lg font-semibold">{contact || "Contact name"}</p>
        <ul className="mt-2 divide-y divide-hairline text-sm">
          {docLines.map((line, i) => (
            <li key={i} className="flex py-1.5">
              <span>{line.description || "Line description"}</span>
              <span className="money ms-auto">{line.amount || "0.00"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-hairline pt-2 text-sm">
          Total <span className="money float-end font-semibold">
            {docLines.reduce((n, l) => n + (Number(l.amount) || 0), 0).toFixed(2)}
          </span>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
        {(["all", "draft", "open", "part-paid", "paid", "overdue"] as const).map((tab) => (
          <button key={tab} aria-pressed={statusTab === tab} onClick={() => setStatusTab(tab)}
            className={`rounded-full border border-hairline px-3 py-1 text-xs capitalize ${statusTab === tab ? "bg-accent font-medium text-on-accent" : ""}`}>
            {tab}
          </button>
        ))}
        <label className="ms-auto text-xs text-ink-muted">Search
          <input aria-label="Search documents" value={docSearch}
            onChange={(e) => setDocSearch(e.target.value)}
            className="ms-1 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
        </label>
      </div>
      {visibleDocs.length === 0 && <p className="mt-2 text-sm text-ink-muted">No documents match. Create one above.</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {visibleDocs.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{doc.number}</span>
            <span>{doc.contact}</span>
            <span className="text-ink-muted">{doc.date} · due {doc.dueDate}</span>
            <span className="money">{doc.currency ? `${doc.currency} ` : ""}{money(docTotal(doc, pack))}{doc.rate ? ` @ ${doc.rate}` : ""}</span>
            <span className="text-xs text-ink-muted">
              {docStatus(doc, pack)}{docStatus(doc, pack) !== "draft" && docStatus(doc, pack) !== "paid"
                ? ` · balance ${money(docBalance(doc, pack))}` : ""}
            </span>
            <span className="ms-auto flex gap-2">
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button className="text-xs underline" onClick={() => onConvert(doc)}>
                  Convert to {doc.kind === "po" ? "bill" : "invoice"}
                </button>
              )}
              {doc.status === "draft" && doc.kind !== "quote" && doc.kind !== "po" && doc.kind !== "so" && (
                <>
                  <button className="text-xs underline" onClick={() => onPost(doc)}>Post</button>
                  <button className="text-xs underline" onClick={() => onVoidDraft(doc)}>Void draft</button>
                </>
              )}
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button className="text-xs underline" onClick={() => onVoidDraft(doc)}>Void</button>
              )}
              <button className="text-xs underline" onClick={() => setPrinting(doc)}>Print</button>
              <a className="text-xs underline" href={documentMailto(doc, pack, currency, locale)}>Email draft</a>
              {doc.kind === "invoice" && doc.status !== "draft" && !doc.number.startsWith("CN-") && (
                <button className="text-xs underline" onClick={() => onCreditNote(doc)}>Credit note</button>
              )}
              {doc.status !== "draft" && docBalance(doc, pack) > 0n && (
                <span className="flex items-center gap-1">
                  <input aria-label={`Payment amount ${doc.number}`} placeholder="Full balance"
                    value={payAmounts[doc.id] ?? ""}
                    onChange={(e) => setPayAmounts((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" />
                  {doc.currency && (
                    <input aria-label={`Payment rate ${doc.number}`} placeholder="Pay rate"
                      value={payRates[doc.id] ?? ""}
                      onChange={(e) => setPayRates((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                      className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" />
                  )}
                  <button className="text-xs underline" onClick={() => onPay(doc, payAmounts[doc.id] ?? "", payRates[doc.id] ?? "")}>
                    {doc.kind === "invoice" ? "Record receipt" : "Record payment"}
                  </button>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {printing && (
        <div className="print-area mt-4 rounded-lg border border-hairline px-6 py-6" aria-label={`Print ${printing.number}`}>
          <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink</p>
          <h3 className="mt-1 text-2xl font-semibold">
            {{ invoice: "Tax invoice", bill: "Bill", quote: "Quote", po: "Purchase order", so: "Sales order" }[printing.kind]} {printing.number}
          </h3>
          <p className="mt-2 text-sm">{printing.contact}</p>
          <p className="text-sm text-ink-muted">Issued {printing.date} · Due {printing.dueDate}</p>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {printing.lines.map((l, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="py-1">{l.description}{l.taxCode ? ` (${l.taxCode})` : ""}</td>
                  <td className="money py-1 text-end">{money(l.amountMinor)}</td>
                </tr>
              ))}
              <tr className="border-t border-hairline font-semibold">
                <td className="py-1">Total {currency}</td>
                <td className="money py-1 text-end">{money(docTotal(printing, pack))}</td>
              </tr>
              <tr>
                <td className="py-1">Balance due</td>
                <td className="money py-1 text-end">{money(docBalance(printing, pack))}</td>
              </tr>
            </tbody>
          </table>
          <div className="no-print mt-4 flex gap-2">
            <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
              onClick={() => window.print()}>Print / save PDF</button>
            <button className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => setPrinting(null)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function ContactsChart({ contacts, documents, pack, currency, locale, chart, onAddContact, onAddAccount, onToggleArchive }: {
  contacts: string[]; documents: Document[]; pack: CountryPack;
  currency: CurrencyCode; locale: string; chart: Account[];
  onAddContact: (name: string) => void;
  onAddAccount: (code: string, name: string, role: string) => void;
  onToggleArchive: (code: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("expense");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const openFor = (c: string, kind: DocKind) => documents
    .filter((d) => d.contact === c && d.kind === kind && d.status !== "draft")
    .reduce((n, d) => n + docBalance(d, pack), 0n);
  return (
    <section aria-label="Contacts and chart" className="mt-4 grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Contacts")}</h2>
        <div className="mt-2 flex gap-2">
          <input aria-label="New contact" placeholder="New contact" value={contact}
            onChange={(e) => setContact(e.target.value)} className={inputCls} />
          <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
            onClick={() => { onAddContact(contact); setContact(""); }}>Add contact</button>
        </div>
        <ul className="mt-2 space-y-1 text-sm">
          {contacts.map((c) => (
            <li key={c} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{c}</span>
              <span className="ms-auto text-xs text-ink-muted">
                owes <span className="money">{money(openFor(c, "invoice"))}</span>
                {" · "}owed <span className="money">{money(openFor(c, "bill"))}</span>
              </span>
            </li>
          ))}
          {contacts.length === 0 && <li className="text-ink-muted">No contacts yet.</li>}
        </ul>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Chart of accounts")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <input aria-label="Account code" placeholder="Code" value={code}
            onChange={(e) => setCode(e.target.value)} className={`${inputCls} w-20`} />
          <input aria-label="Account name" placeholder="Name" value={name}
            onChange={(e) => setName(e.target.value)} className={inputCls} />
          <select aria-label="Account role" value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
            {["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
              "tax_payable", "equity", "retained_earnings", "revenue", "expense"].map((r) =>
              <option key={r} value={r}>{r}</option>)}
          </select>
          <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
            onClick={() => { onAddAccount(code, name, role); setCode(""); setName(""); }}>Add account</button>
        </div>
        <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
          {[...chart].sort((a, b) => a.code.localeCompare(b.code)).map((a) => (
            <li key={a.code} className="flex items-center gap-3 border-t border-hairline py-1">
              <span className="font-mono text-xs">{a.code}</span>
              <span className={a.archived ? "text-ink-muted line-through" : ""}>{a.name}</span>
              <span className="text-xs text-ink-muted">{a.role}</span>
              <button className="ms-auto text-xs underline" onClick={() => onToggleArchive(a.code)}>
                {a.archived ? "Restore" : "Archive"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import type { BankLine } from "../../core/bank";

export function BankPanel({ lines, currency, locale, onImport, onCreateDraft }: {
  lines: BankLine[]; currency: CurrencyCode; locale: string;
  onImport: (text: string) => void;
  onCreateDraft: (line: BankLine) => void;
}) {
  const [text, setText] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const matched = lines.filter((l) => l.matchedEntrySeq !== null).length;
  return (
    <section aria-label="Bank reconciliation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        Bank reconciliation{" "}
        <span className="font-normal text-ink-muted">
          {lines.length ? `${matched} of ${lines.length} matched` : "import CSV, CAMT.053, MT940 or OFX"}
        </span>
      </h2>
      <div className="mt-2 grid gap-4 md:grid-cols-[55%_45%]">
        <div className="flex flex-wrap items-start gap-2">
        <textarea aria-label="Bank statement CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Date,Description,Amount\n23/12/2026,Client receipt,118000.00"}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onImport(text); setText(""); }}>Import statement</button>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Suggestions</p>
          <p className="mt-1 text-sm text-ink-muted">
            Rule, match and memory suggestions appear in Bank rules and Categorise below,
            with reasons. Nothing posts without your review.
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
        Triage queue · unmatched first
      </p>
      <ul className="mt-1 space-y-1 text-sm">
        {[...lines].sort((a, b) => Number(a.matchedEntrySeq !== null) - Number(b.matchedEntrySeq !== null)).map((line) => (
          <li key={line.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="text-ink-muted">{line.date}</span>
            <span>{line.description}</span>
            <span className="money">{money(line.amountMinor)}</span>
            {line.matchedEntrySeq !== null
              ? <span className="text-xs text-proof-ok">Matched entry #{line.matchedEntrySeq}</span>
              : <span className="text-xs text-warning">Unmatched</span>}
            {line.matchedEntrySeq === null && (
              <button className="ms-auto text-xs underline" onClick={() => onCreateDraft(line)}>
                Create journal draft
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

import { accountBalances as balancesOf } from "../../core/ledger";
import { profitLoss as plOf } from "../../core/reports";

export function WorkQueue({ entries, documents, bankLines, pack, currency, locale, chart, today }: {
  entries: PostedEntry[]; documents: Document[]; bankLines: BankLine[];
  pack: CountryPack; currency: CurrencyCode; locale: string; chart: Account[]; today: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const overdue = documents.filter((d) => d.kind === "invoice" && d.status !== "draft"
    && docBalance(d, pack) > 0n && d.dueDate < today);
  const billsDue = documents.filter((d) => d.kind === "bill" && d.status !== "draft"
    && docBalance(d, pack) > 0n);
  const unmatched = bankLines.filter((l) => l.matchedEntrySeq === null);
  const cash = balancesOf(entries).get("1010 Bank — Main") ?? 0n;
  const profit = plOf(entries, chart).netProfit;
  const empty = entries.length === 0 && documents.length === 0;
  const queue = [
    ...overdue.map((d) => ({ label: `Chase overdue invoice ${d.number} · ${d.contact}`, value: money(docBalance(d, pack)) })),
    ...billsDue.map((d) => ({ label: `Pay bill ${d.number} · ${d.contact}`, value: money(docBalance(d, pack)) })),
    ...unmatched.slice(0, 5).map((l) => ({ label: `Review bank line · ${l.description}`, value: money(l.amountMinor) })),
  ];
  if (empty) {
    return (
      <section aria-label="Work queue" className="mt-4 rounded-xl border border-hairline bg-paper-raised px-6 py-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Ledger desk</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Your books, in permanent ink.</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          Start with demo data in Settings, post a journal entry, or create your first invoice.
          Everything stays in this browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-md bg-accent px-3 py-1.5 font-medium text-on-accent">1 · Load demo data</span>
          <span className="rounded-md border border-hairline px-3 py-1.5">2 · Review the work queue</span>
          <span className="rounded-md border border-hairline px-3 py-1.5">3 · Post with proof</span>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Work queue" className="mt-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-4">
        {([["Cash at bank", money(cash)], ["Net profit", money(profit)],
          ["Overdue invoices", overdue.length ? String(overdue.length) : "None"],
          ["Posted entries", String(entries.length)]] as [string, string][]).map(([label, value]) => (
          <div key={label} className="bg-paper-raised px-4 py-3">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Ready for review</h2>
        {queue.length === 0
          ? <p className="mt-1 text-sm text-ink-muted">Nothing waiting. Books are clear.</p>
          : <ul className="mt-1 divide-y divide-hairline text-sm">
              {queue.map((q, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#8a5a10]" aria-hidden />
                  <span>{q.label}</span>
                  <span className="money ms-auto font-medium">{q.value}</span>
                </li>
              ))}
            </ul>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Recent activity</h2>
        <ul className="mt-1 divide-y divide-hairline text-sm">
          {entries.slice(-5).reverse().map((e) => (
            <li key={e.seq} className="flex gap-3 py-2">
              <span className="text-ink-muted">#{e.seq}</span>
              <span>{e.date}</span>
              <span className="truncate">{e.lines[0]?.description || e.lines[0]?.account}</span>
              <span className="money ms-auto">{money(e.lines.reduce((n, l) => n + (l.amountMinor > 0n ? l.amountMinor : 0n), 0n))}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function OpeningBalances({ chart, onPost }: {
  chart: Account[];
  onPost: (rows: { account: string; amount: string }[]) => void;
}) {
  const [rows, setRows] = useState([{ account: "", amount: "" }]);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Opening balances" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Opening balances")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Signed amounts: debit positive, credit negative. Difference posts to opening equity so the entry balances.
      </p>
      <div className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <select aria-label={`Opening account ${i + 1}`} value={row.account}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, account: e.target.value } : r))}
              className={inputCls}>
              <option value="">Choose account</option>
              {chart.filter((a) => !a.archived).map((a) =>
                <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} {a.name}</option>)}
            </select>
            <input aria-label={`Opening amount ${i + 1}`} placeholder="Signed amount" value={row.amount}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
              className={`${inputCls} w-36`} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setRows((prev) => [...prev, { account: "", amount: "" }])}>Add row</button>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onPost(rows)}>Post opening balances</button>
      </div>
    </section>
  );
}

import { inventoryValue, marginPercent, type InventoryItem, stockHistory } from "../../core/inventory";

export function InventoryPanel({ items, activity, currency, locale, onAdd, onAdjust, onCount }: {
  items: InventoryItem[]; activity: { at: string; text: string }[]; currency: CurrencyCode; locale: string;
  onAdd: (sku: string, name: string, quantity: string, unitCost: string) => void;
  onAdjust: (item: InventoryItem, delta: string) => void;
  onCount: (item: InventoryItem, counted: string) => void;
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [deltas, setDeltas] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Inventory" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        Inventory <span className="font-normal text-ink-muted">value {money(inventoryValue(items))}</span>
      </h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Item SKU" placeholder="SKU" value={sku}
          onChange={(e) => setSku(e.target.value)} className={`${inputCls} w-28`} />
        <input aria-label="Item name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Item quantity" placeholder="Qty" value={quantity}
          onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-20`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Item unit cost" placeholder="Unit cost" value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)} className={`${inputCls} w-28`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onAdd(sku, name, quantity, unitCost); setSku(""); setName(""); setQuantity(""); setUnitCost(""); }}>
          Add item
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span>
            <span>{item.name}</span>
            <span className="text-ink-muted">{item.quantity} on hand · {money(item.unitCostMinor)} each</span>
            <span className="money">{money(BigInt(Math.round(item.quantity)) * item.unitCostMinor)}</span>
            <span className="ms-auto flex items-center gap-1">
              <input aria-label={`Adjust quantity ${item.sku}`} placeholder="+5 or -3"
                value={deltas[item.id] ?? ""}
                onChange={(e) => setDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" />
              <button className="text-xs underline" onClick={() => onAdjust(item, deltas[item.id] ?? "")}>
                Adjust stock
              </button>
              <input aria-label={`Counted quantity ${item.sku}`} placeholder="Counted"
                value={counts[item.id] ?? ""}
                onChange={(e) => setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" />
              <button className="text-xs underline" onClick={() => onCount(item, counts[item.id] ?? "")}>
                Stock count
              </button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="text-ink-muted">No inventory items yet.</li>}
      </ul>
      <h3 className="mt-3 text-xs font-semibold">Adjustment history</h3>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        {stockHistory(activity).map((a, i) => (
          <li key={i}>{a.at.slice(0, 10)} · {a.text}</li>
        ))}
        {stockHistory(activity).length === 0 && <li>No stock adjustments yet.</li>}
      </ul>
    </section>
  );
}

export function PayrollPanel({ onImport }: { onImport: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <section aria-label="Payroll import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payroll journal import")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        CSV: employee, gross, tax withheld, super, net. Gross must equal tax + net.
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        <textarea aria-label="Payroll CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Employee,Gross,Tax,Super,Net\nAyesha,200000,30000,22000,170000"}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onImport(text); setText(""); }}>Post payroll journal</button>
      </div>
    </section>
  );
}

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

export function AssetsPanel({ assets, currency, locale, onAdd, onDepreciate }: {
  assets: FixedAsset[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string, cost: string, lifeYears: string) => void;
  onDepreciate: (asset: FixedAsset) => void;
}) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [life, setLife] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Fixed assets" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Fixed assets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Asset name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Asset cost" placeholder="Cost" value={cost}
          onChange={(e) => setCost(e.target.value)} className={`${inputCls} w-32`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Asset life years" placeholder="Life (years)" value={life}
          onChange={(e) => setLife(e.target.value)} className={`${inputCls} w-28`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onAdd(name, cost, life); setName(""); setCost(""); setLife(""); }}>
          Add asset
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {assets.map((asset) => (
          <li key={asset.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span>{asset.name}</span>
            <span className="text-ink-muted">
              cost {money(asset.costMinor)} · {asset.lifeYears}y · {asset.monthsDepreciated} months
            </span>
            <span>book value <span className="money">{money(bookValue(asset))}</span></span>
            <span className="text-ink-muted">{money(monthlyDepreciation(asset))}/month</span>
            <button className="ms-auto text-xs underline" onClick={() => onDepreciate(asset)}>
              Post depreciation
            </button>
          </li>
        ))}
        {assets.length === 0 && <li className="text-ink-muted">No fixed assets yet.</li>}
      </ul>
    </section>
  );
}

export function BudgetsPanel({ budgets, entries, chart, currency, locale, onAdd, onRemove }: {
  budgets: Budget[]; entries: PostedEntry[]; chart: { code: string; name: string }[];
  currency: CurrencyCode; locale: string;
  onAdd: (account: string, month: string, amount: string) => void;
  onRemove: (id: string) => void;
}) {
  const [account, setAccount] = useState("");
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const rows = budgetRows(budgets, entries);
  return (
    <section aria-label="Budgets" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Budgets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label="Budget account" value={account} onChange={(e) => setAccount(e.target.value)} className={inputCls}>
          <option value="">Account</option>
          {chart.map((a) => <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} {a.name}</option>)}
        </select>
        <input aria-label="Budget month" placeholder="2026-12" value={month}
          onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-28`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Budget amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-32`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onAdd(account, month, amount); setAmount(""); }}>Add budget</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.account} · {r.month}</span>
            <span className="text-ink-muted">budget <span className="money">{money(r.amountMinor)}</span></span>
            <span>actual <span className="money">{money(r.actualMinor)}</span></span>
            <span className={r.varianceMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              variance <span className="money">{money(r.varianceMinor)}</span></span>
            <button className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">No budgets yet.</li>}
      </ul>
    </section>
  );
}

export function ProjectsPanel({ projects, entries, currency, locale, onAdd, onTagDraft }: {
  projects: string[]; entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string) => void; onTagDraft: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const totals = projectTotals(entries);
  return (
    <section aria-label="Projects" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Projects")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Project name" placeholder="Project name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => { onAdd(name); setName(""); }}>Add project</button>
        {projects.map((pr) => (
          <button key={pr} className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => onTagDraft(pr)}>Tag draft: {pr}</button>
        ))}
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {totals.map((t) => (
          <li key={t.project} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{t.project}</span>
            <span className="text-ink-muted">income <span className="money">{money(t.incomeMinor)}</span></span>
            <span className="text-ink-muted">expense <span className="money">{money(t.expenseMinor)}</span></span>
            <span>net <span className="money">{money(t.netMinor)}</span></span>
          </li>
        ))}
        {totals.length === 0 && <li className="text-ink-muted">No tagged entries yet. Tag a draft, then post it.</li>}
      </ul>
    </section>
  );
}

export function RolesPanel({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <section aria-label="Local role" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Local role")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        One device, one role at a time. Viewer can read everything and post nothing.
      </p>
      <select aria-label="Role" value={role} onChange={(e) => onChange(e.target.value as Role)}
        className="mt-2 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm">
        {(["owner", "bookkeeper", "viewer"] as Role[]).map((r) => (
          <option key={r} value={r}>{roleLabel(r)}</option>
        ))}
      </select>
    </section>
  );
}

export function AuditExportPanel({ entries, activity }: {
  entries: PostedEntry[]; activity: { at: string; text: string }[];
}) {
  const download = (name: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section aria-label="Audit export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Audit export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Every posted line with its hash chain, plus the activity log. For your accountant or auditor.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => download(`ledgink-audit-${today}.csv`, auditCsv(entries))}>
          Download audit CSV ({entries.length} entries)
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download(`ledgink-activity-${today}.csv`, activityCsv(activity))}>
          Download activity CSV
        </button>
      </div>
    </section>
  );
}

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
        <select aria-label="Rule account" value={account} onChange={(e) => setAccount(e.target.value)} className={inputCls}>
          <option value="">Account</option>
          {chart.map((a) => <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} {a.name}</option>)}
        </select>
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
      <h2 className="text-sm font-semibold">{panelTitle("Cashflow forecast, next 4 weeks")}</h2>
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

export function TimesheetPanel({ onCreate }: {
  onCreate: (contact: string, text: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [text, setText] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Timesheet to invoice" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Timesheet to invoice")}</h2>
      <p className="mt-1 text-sm text-ink-muted">One row per task: description, hours, hourly rate.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Timesheet contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} />
      </div>
      <textarea aria-label="Timesheet rows" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Bookkeeping,7.5,2000"}
        className="mt-2 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" />
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        onClick={() => onCreate(contact, text)}>Create invoice draft</button>
    </section>
  );
}

export function LoanPanel({ currency, locale, onPostPayment }: {
  currency: CurrencyCode; locale: string;
  onPostPayment: (row: LoanRow) => void;
}) {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let rows: LoanRow[] = [];
  try {
    if (principal && months) rows = amortisation(BigInt(Math.round(Number(principal) * 100)), Number(rate || 0), Number(months));
  } catch { rows = []; }
  return (
    <section aria-label="Loan amortisation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Loan amortisation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input inputMode="decimal" autoComplete="off" aria-label="Loan principal" placeholder="Principal" value={principal}
          onChange={(e) => setPrincipal(e.target.value)} className={`${inputCls} w-32`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Loan annual rate percent" placeholder="Rate % p.a." value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Loan months" placeholder="Months" value={months}
          onChange={(e) => setMonths(e.target.value)} className={`${inputCls} w-24`} />
      </div>
      <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
        {rows.map((r) => (
          <li key={r.month} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>Month {r.month}</span>
            <span>payment <span className="money">{money(r.paymentMinor)}</span></span>
            <span className="text-ink-muted">interest <span className="money">{money(r.interestMinor)}</span></span>
            <span className="text-ink-muted">principal <span className="money">{money(r.principalMinor)}</span></span>
            <span>balance <span className="money">{money(r.balanceMinor)}</span></span>
            <button className="ms-auto text-xs underline" onClick={() => onPostPayment(r)}>Post payment</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Enter principal, rate and months for the schedule.</li>}
      </ul>
    </section>
  );
}

export function ReportPackPanel({ entries, chart, documents, pack, currency, locale }: {
  entries: PostedEntry[]; chart: Account[]; documents: Document[]; pack: CountryPack;
  currency: CurrencyCode; locale: string;
}) {
  const [open, setOpen] = useState(false);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const today = new Date().toISOString().slice(0, 10);
  const pl = profitLoss(entries, chart);
  const bs = balanceSheet(entries, chart);
  const ar = agedReceivables(documents, pack, today);
  const ap = agedPayables(documents, pack, today);
  const balances = [...accountBalances(entries).entries()].sort();
  const section = (title: string, rows: [string, bigint][]) => (
    <div className="mt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex border-t border-hairline py-1">
            <span>{label}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Nothing yet.</li>}
      </ul>
    </div>
  );
  return (
    <section aria-label="Report pack" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Report pack")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Trial balance, profit and loss, balance sheet, aged receivables and payables, tax summary. One print, save as PDF.
      </p>
      <div className="no-print mt-2 flex gap-2">
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => setOpen((v) => !v)}>{open ? "Hide pack" : "Preview pack"}</button>
        {open && (
          <button className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => window.print()}>Print / save PDF</button>
        )}
      </div>
      {open && (
        <div className="print-area mt-4 rounded-lg border border-hairline px-6 py-6">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink report pack</p>
          <h3 className="mt-1 text-2xl font-semibold">Reports at {today}</h3>
          {section("Trial balance", balances)}
          {section("Profit and loss", [
            ...pl.income.map((l): [string, bigint] => [l.account, l.amount]),
            ...pl.expenses.map((l): [string, bigint] => [l.account, -l.amount]),
            ["Net profit", pl.netProfit],
          ])}
          {section("Balance sheet", [
            ...bs.assets.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.liabilities.map((l): [string, bigint] => [l.account, l.amount]),
            ...bs.equity.map((l): [string, bigint] => [l.account, l.amount]),
            ["Retained earnings", bs.retainedEarnings],
          ])}
          {section("Aged receivables", [["Current", ar.current], ["1-30 days", ar.d30], ["31-60 days", ar.d60], ["Over 60 days", ar.d90plus]])}
          {section("Aged payables", [["Current", ap.current], ["1-30 days", ap.d30], ["31-60 days", ap.d60], ["Over 60 days", ap.d90plus]])}
          {section("Tax summary", taxSummary(entries).map((r): [string, bigint] => [`${r.code} tax`, r.tax]))}
          <p className="mt-4 text-xs text-ink-muted">
            {bs.balances ? "Balance sheet balances." : "Balance sheet does not balance. Investigate."}
            {" "}Generated locally by Ledgink.
          </p>
        </div>
      )}
    </section>
  );
}

export function RecurringPanel({ list, currency, locale, onAdd, onGenerate, onRemove }: {
  list: RecurringInvoice[]; currency: CurrencyCode; locale: string;
  onAdd: (contact: string, description: string, amount: string, intervalDays: string) => void;
  onGenerate: () => void; onRemove: (id: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [interval, setInterval] = useState("30");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const today = new Date().toISOString().slice(0, 10);
  const due = dueRecurring(list, today);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Recurring invoices" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Recurring invoices")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{due.length} due today. Generating creates drafts only.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Recurring contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} />
        <input aria-label="Recurring description" placeholder="Description" value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        <input inputMode="decimal" autoComplete="off" aria-label="Recurring amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} />
        <input inputMode="decimal" autoComplete="off" aria-label="Recurring interval days" placeholder="Every days" value={interval}
          onChange={(e) => setInterval(e.target.value)} className={`${inputCls} w-24`} />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => onAdd(contact, description, amount, interval)}>Add recurring</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={onGenerate}>
          Generate due drafts
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.contact} · {r.description}</span>
            <span className="money">{money(r.amountMinor)}</span>
            <span className="text-ink-muted">every {r.intervalDays} days · next {r.nextDate}</span>
            <button className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaymentLinkPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const [link, setLink] = useState(() => localStorage.getItem(companyKey("paymentLink")) ?? "");
  const [copied, setCopied] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const open = documents.filter((d) => d.kind === "invoice" && d.status !== "draft" && docBalance(d, pack) > 0n);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Payment links" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payment link")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Paste your own https payment link from your provider. Ledgink never takes payments or a cut.
      </p>
      <input aria-label="Your payment link" placeholder="https://…" value={link}
        onChange={(e) => { setLink(e.target.value); localStorage.setItem(companyKey("paymentLink"), e.target.value); }}
        className={`${inputCls} mt-2 w-full`} />
      {link && !isSafePaymentLink(link) && (
        <p className="mt-1 text-sm text-proof-bad">Link must start with https://</p>
      )}
      <ul className="mt-2 space-y-1 text-sm">
        {open.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docBalance(d, pack))}</span>
            <button className="ms-auto text-xs underline" disabled={!isSafePaymentLink(link)}
              onClick={() => {
                void navigator.clipboard.writeText(paymentRequestText(d, pack, currency, locale, link));
                setCopied(d.number);
              }}>
              {copied === d.number ? "Copied" : "Copy payment request"}
            </button>
          </li>
        ))}
        {open.length === 0 && <li className="text-ink-muted">No open invoices.</li>}
      </ul>
    </section>
  );
}

export function StatementPanel({ documents, pack, currency, locale, kind, title }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  kind: "invoice" | "bill"; title: string;
}) {
  const contacts = [...new Set(documents.filter((d) => d.kind === kind).map((d) => d.contact))].sort();
  const [contact, setContact] = useState("");
  const [open, setOpen] = useState(false);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const s = contact ? statement(documents, pack, contact, kind) : null;
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={title} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="no-print mt-2 flex flex-wrap gap-2">
        <select aria-label={`${title} contact`} value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls}>
          <option value="">Choose contact</option>
          {contacts.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {s && (
          <>
            <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
              onClick={() => setOpen((v) => !v)}>{open ? "Hide" : "Preview"}</button>
            {open && <button className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => window.print()}>Print / save PDF</button>}
          </>
        )}
      </div>
      {open && s && (
        <div className="print-area mt-4 rounded-lg border border-hairline px-6 py-6">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink statement</p>
          <h3 className="mt-1 text-2xl font-semibold">{contact}</h3>
          <ul className="mt-3 space-y-1 text-sm">
            {s.rows.map((r) => (
              <li key={r.doc.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
                <span>{r.doc.date} · {r.doc.number}</span>
                <span>total <span className="money">{money(r.totalMinor)}</span></span>
                <span className="text-ink-muted">paid <span className="money">{money(r.paidMinor)}</span></span>
                <span className="ms-auto">balance <span className="money">{money(r.balanceMinor)}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex border-t border-hairline pt-2 text-sm font-semibold">
            Balance due <span className="money ms-auto">{money(s.balanceMinor)} {currency}</span>
          </p>
        </div>
      )}
    </section>
  );
}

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
        <select aria-label="Claim account" value={account} onChange={(e) => setAccount(e.target.value)} className={inputCls}>
          {chart.filter((a) => a.code.startsWith("5")).map((a) =>
            <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} {a.name}</option>)}
        </select>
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
  const [employees, setEmployees] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("employees")) ?? "[]") as string[]; }
    catch { return []; }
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
    localStorage.setItem(companyKey("employees"), JSON.stringify(next));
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
      {employees.length > 0 && <p className="mt-1 text-sm text-ink-muted">Employees: {employees.join(", ")}</p>}
      {open && (
        <div className="print-area mt-4 rounded-lg border border-hairline px-6 py-6">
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
  const [balances, setBalances] = useState<LeaveBalance[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("leave")) ?? "[]") as LeaveBalance[]; }
    catch { return []; }
  });
  const [employee, setEmployee] = useState("");
  const [type, setType] = useState("Annual");
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const save = (next: LeaveBalance[]) => {
    setBalances(next);
    localStorage.setItem(companyKey("leave"), JSON.stringify(next));
  };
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
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Leave employee" placeholder="Employee" value={employee}
          onChange={(e) => setEmployee(e.target.value)} className={inputCls} />
        <select aria-label="Leave type" value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
          <option>Annual</option><option>Personal</option><option>Sick</option><option>Long service</option>
        </select>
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
  onDraft: (vendor: string, total: string) => void;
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
        onClick={() => onDraft(draft.vendor, draft.total)}>Create bill draft</button>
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

import {
  decideApproval, inboxQueue, localApiSchema, statementPortalHtml, webhookLogCsv,
  type ApprovalItem, type InboxItem,
} from "../../core/workflow";

export function WorkflowPanel({ currency }: { currency: CurrencyCode }) {
  const [approvals, setApprovals] = useState<ApprovalItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("ledgink.approvals")) ?? "[]")
      .map((a: ApprovalItem & { amountMinor: string }) => ({ ...a, amountMinor: BigInt(a.amountMinor) })); }
    catch { return []; }
  });
  const [inbox, setInbox] = useState<InboxItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("ledgink.inbox")) ?? "[]"); }
    catch { return []; }
  });
  const [label, setLabel] = useState("");
  const [docName, setDocName] = useState("");
  const save = (next: ApprovalItem[]) => {
    setApprovals(next);
    localStorage.setItem(companyKey("ledgink.approvals"),
      JSON.stringify(next.map((a) => ({ ...a, amountMinor: a.amountMinor.toString() }))));
  };
  const saveInbox = (next: InboxItem[]) => {
    setInbox(next);
    localStorage.setItem(companyKey("ledgink.inbox"), JSON.stringify(next));
  };
  const download = (name: string, text: string, type = "text/plain") => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="Approvals and inbox" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">Approvals and document inbox</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Queue bills and invoices for approval, and documents waiting to be entered. Local only.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Approval label" placeholder="Bill or invoice label" value={label}
          onChange={(e) => setLabel(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" />
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => {
            if (!label.trim()) return;
            save([...approvals, {
              id: crypto.randomUUID(), kind: "bill", label: label.trim(), amountMinor: 0n,
              state: "pending", decidedBy: "", decidedAt: "",
            }]);
            setLabel("");
          }}>Queue for approval</button>
        <input aria-label="Inbox document name" placeholder="Document name" value={docName}
          onChange={(e) => setDocName(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" />
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => {
            if (!docName.trim()) return;
            saveInbox([...inbox, {
              id: crypto.randomUUID(), name: docName.trim(), kind: "other",
              receivedAt: new Date().toISOString().slice(0, 10), done: false,
            }]);
            setDocName("");
          }}>Add to inbox</button>
      </div>
      <ul className="mt-2 text-sm">
        {approvals.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>{a.label} · {a.state}{a.decidedBy ? ` by ${a.decidedBy}` : ""}</span>
            {a.state === "pending" && (<>
              <button className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "approved", "Owner", new Date().toISOString().slice(0, 10)))}>Approve</button>
              <button className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "rejected", "Owner", new Date().toISOString().slice(0, 10)))}>Reject</button>
            </>)}
          </li>
        ))}
        {inboxQueue(inbox).map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>Inbox: {i.name} · {i.receivedAt}</span>
            <button className="underline" onClick={() =>
              saveInbox(inbox.map((x) => x.id === i.id ? { ...x, done: true } : x))}>Mark entered</button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-api-schema.json", JSON.stringify(localApiSchema, null, 2), "application/json")}>
          Local API schema</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-webhook-log.csv", webhookLogCsv(approvals.map((a) => ({
            id: a.id, type: `approval.${a.state}`, at: a.decidedAt, payload: { label: a.label },
          }))), "text/csv")}>Webhook event log</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("statement.html", statementPortalHtml("Client",
            approvals.map((a) => ({ date: a.decidedAt, label: a.label, amount: formatMoney(a.amountMinor, currency) }))),
            "text/html")}>Client statement HTML</button>
      </div>
    </section>
  );
}
