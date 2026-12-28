// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { cashMovement } from "../../core/cash-chart";
import { workQueue } from "../../core/work-queue";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { accountRoleLabel, type Account } from "../../core/accounts";
import { docBalance, docStatus, docTotal, previewTotals, type DocKind, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import { bankSummary, type BankLine } from "../../core/bank";
import { accountBalances as balancesOf } from "../../core/ledger";
import { profitLoss as plOf } from "../../core/reports";
import { inventoryValue, lowStockItems, type InventoryItem, stockHistory } from "../../core/inventory";

import { documentMailto } from "../../core/email-draft";


export function Documents({ documents, pack, currency, locale, contacts, company = "", initialKind = "invoice", onCreate, onPost, onPay, onCreditNote, onVoidDraft, onConvert }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  contacts: string[]; company?: string; initialKind?: DocKind;
  onCreate: (kind: DocKind, contact: string, lines: { description: string; amount: string; taxCode: string }[], docCurrency: string, rate: string) => void;
  onPost: (doc: Document) => void;
  onCreditNote: (doc: Document) => void;
  onConvert: (doc: Document) => void;
  onVoidDraft: (doc: Document) => void;
  onPay: (doc: Document, amount: string, payRate?: string) => void;
}) {
  const [kind, setKind] = useState<DocKind>(initialKind);
  const [contact, setContact] = useState("");
  const [docLines, setDocLines] = useState([{ description: "", amount: "", taxCode: "" }]);
  const [payAmounts, setPayAmounts] = useState<Record<string, string>>({});
  const [payRates, setPayRates] = useState<Record<string, string>>({});
  const [printing, setPrinting] = useState<Document | null>(null);
  const [docCurrency, setDocCurrency] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [docSearch, setDocSearch] = useState("");
  const sectionKinds: DocKind[] = initialKind === "bill" ? ["bill"]
    : initialKind === "quote" ? ["quote", "so", "po"] : ["invoice"];
  const visibleDocs = documents.filter((doc) =>
    sectionKinds.includes(doc.kind)
    && (statusTab === "all" || docStatus(doc, pack) === statusTab)
    && (!docSearch || `${doc.number} ${doc.contact}`.toLowerCase().includes(docSearch.toLowerCase())));
  const [rate, setRate] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={initialKind === "bill" ? "Bills" : initialKind === "quote" ? "Quotes and orders" : "Invoices"} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{initialKind === "bill" ? "New bill" : initialKind === "quote" ? "New quote or order" : "New invoice"}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <AriaSelect label="Document kind" value={kind}
          onChange={(value) => setKind(value as DocKind)}
          options={[
            { value: "invoice", label: "Invoice" }, { value: "bill", label: "Bill" },
            { value: "quote", label: "Quote" }, { value: "so", label: "Sales order" },
            { value: "po", label: "Purchase order" },
          ]} />
        <label className="text-xs text-ink-muted">Contact <input aria-label="Contact" placeholder="Contact" value={contact} list="ledgink-contacts"
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
        <datalist id="ledgink-contacts">{contacts.map((c) => <option key={c} value={c} />)}</datalist>
        {docLines.map((line, i) => (
          <span key={i} className="flex flex-wrap gap-2">
            <label className="text-xs text-ink-muted">Description <input aria-label={i === 0 ? "Document description" : `Document description ${i + 1}`}
              placeholder="Description" value={line.description}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, description: e.target.value } : l))}
              className={inputCls} /></label>
            <label className="text-xs text-ink-muted">Amount <input aria-label={i === 0 ? "Document amount" : `Document amount ${i + 1}`}
              placeholder="Amount (net)" value={line.amount}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, amount: e.target.value } : l))}
              className={`${inputCls} w-32`} /></label>
            <AriaSelect label={i === 0 ? "Document tax code" : `Document tax code ${i + 1}`}
              value={line.taxCode || "none"}
              onChange={(value) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, taxCode: value === "none" ? "" : value } : l))}
              options={[{ value: "none", label: "No tax" }, ...pack.codes.map((c) => ({ value: c.code, label: c.code }))]} />
            {docLines.length > 1 && (
              <button className="rounded-md border border-hairline px-2 py-1 text-sm"
                aria-label={`Remove line ${i + 1}`}
                onClick={() => setDocLines((prev) => prev.filter((_, j) => j !== i))}>Remove line</button>
            )}
          </span>
        ))}
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setDocLines((prev) => [...prev, { description: "", amount: "", taxCode: "" }])}>
          Add line
        </button>
        <label className="text-xs text-ink-muted">Currency <input aria-label="Document currency" placeholder="Blank = base" value={docCurrency}
          onChange={(e) => setDocCurrency(e.target.value.toUpperCase())} className={`${inputCls} w-28`} /></label>
        <label className="text-xs text-ink-muted">Rate <input inputMode="decimal" autoComplete="off" aria-label="Exchange rate" placeholder="Rate to base" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button disabled={!contact.trim() || !docLines.some((l) => l.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onCreate(kind, contact, docLines, docCurrency, rate); setDocLines([{ description: "", amount: "", taxCode: "" }]); }}>
          Add{" "}{kind}
        </button>
        {(!contact.trim() || !docLines.some((l) => l.amount.trim())) && (
          <span className="text-xs text-ink-muted">Add a contact and an amount first.</span>
        )}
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
        {(() => { const totals = previewTotals(docLines, pack, currency); return (
          <div className="mt-2 space-y-1 border-t border-hairline pt-2 text-sm">
            <p>Subtotal <span className="money float-end">{money(totals.netMinor)}</span></p>
            <p>Tax <span className="money float-end">{money(totals.taxMinor)}</span></p>
            <p className="font-semibold">Total ({docCurrency || currency})
              <span className="money float-end">{money(totals.totalMinor)}</span></p>
            {totals.invalid && <p className="text-warning">Check amounts: one line is not a valid amount.</p>}
            <p className="text-xs text-ink-muted">
              {company ? `From ${company} · ` : ""}Number assigned on save · due date shown below
            </p>
          </div> ); })()}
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
            <span className="text-ink-muted">{doc.date} · due{" "}{doc.dueDate}</span>
            <span className="money">{doc.currency ? `${doc.currency} ` : ""}{money(docTotal(doc, pack))}{doc.rate ? ` @ ${doc.rate}` : ""}</span>
            <span className="text-xs text-ink-muted">
              {docStatus(doc, pack)}{docStatus(doc, pack) !== "draft" && docStatus(doc, pack) !== "paid"
                ? ` · balance ${money(docBalance(doc, pack))}` : ""}
            </span>
            <span className="ms-auto flex gap-2">
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button aria-label={`Convert ${doc.number} to ${doc.kind === "po" ? "bill" : "invoice"}`} className="text-xs underline" onClick={() => onConvert(doc)}>
                  Convert to {doc.kind === "po" ? "bill" : "invoice"}
                </button>
              )}
              {doc.status === "draft" && doc.kind !== "quote" && doc.kind !== "po" && doc.kind !== "so" && (
                <>
                  <button aria-label={`Post ${doc.number}`} className="text-xs underline" onClick={() => onPost(doc)}>Post</button>
                  <button aria-label={`Void draft ${doc.number}`} className="text-xs underline" onClick={() => onVoidDraft(doc)}>Void draft</button>
                </>
              )}
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button aria-label={`Void ${doc.number}`} className="text-xs underline" onClick={() => onVoidDraft(doc)}>Void</button>
              )}
              <button aria-label={`Print ${doc.number}`} className="text-xs underline" onClick={() => setPrinting(doc)}>Print</button>
              <a aria-label={`Email draft ${doc.number}`} className="text-xs underline" href={documentMailto(doc, pack, currency, locale)}>Email draft</a>
              {doc.kind === "invoice" && doc.status !== "draft" && !doc.number.startsWith("CN-") && (
                <button aria-label={`Credit note for ${doc.number}`} className="text-xs underline" onClick={() => onCreditNote(doc)}>Credit note</button>
              )}
              {doc.status !== "draft" && docBalance(doc, pack) > 0n && (
                <span className="flex items-center gap-1">
                  <label className="text-xs">Amount <input aria-label={`Payment amount ${doc.number}`} placeholder="Full balance"
                    value={payAmounts[doc.id] ?? ""}
                    onChange={(e) => setPayAmounts((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
                  {doc.currency && (
                    <label className="text-xs">Rate <input aria-label={`Payment rate ${doc.number}`} placeholder="Pay rate"
                      value={payRates[doc.id] ?? ""}
                      onChange={(e) => setPayRates((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                      className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
                  )}
                  <button aria-label={`${doc.kind === "invoice" ? "Record receipt" : "Record payment"} ${doc.number}`} className="text-xs underline" onClick={() => onPay(doc, payAmounts[doc.id] ?? "", payRates[doc.id] ?? "")}>
                    {doc.kind === "invoice" ? "Record receipt" : "Record payment"}
                  </button>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {printing && (
        <div role="dialog" className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl" aria-label={`Print ${printing.number}`}>
          <button aria-label={`Close print ${printing.number}`} className="no-print float-end text-sm underline" onClick={() => setPrinting(null)}>Close</button>
          <p className="text-xs uppercase tracking-wide text-ink-muted">{company || "Ledgink"}</p>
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
            <button aria-label={`Close print ${printing.number}`} className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => setPrinting(null)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function ContactsChart({ contacts, contactDetails = {}, onContactDetail, documents, pack, currency, locale, chart, onAddContact, onAddAccount, onToggleArchive }: {
  contacts: string[]; contactDetails?: Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>;
  onContactDetail?: (name: string, field: string, value: string) => void;
  initialKind?: DocKind; documents: Document[]; pack: CountryPack;
  currency: CurrencyCode; locale: string; chart: Account[];
  onAddContact: (name: string) => void;
  onAddAccount: (code: string, name: string, role: string) => void;
  onToggleArchive: (code: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [search, setSearch] = useState("");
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
        <p className="mt-1 text-sm text-ink-muted">Balances count posted invoices and bills. Drafts do not move them yet.</p>
        <div className="mt-2 flex gap-2">
          <label className="text-sm">Contact <input aria-label="New contact" placeholder="New contact" value={contact}
            onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
          <button title={!contact.trim() ? "Enter a contact first" : undefined} disabled={!contact.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => { onAddContact(contact); setContact(""); }}>Add contact</button>
        </div>
        <label className="mt-2 block text-sm">Search <input aria-label="Search contacts" placeholder="Search contacts" value={search}
          onChange={(e) => setSearch(e.target.value)} className={`${inputCls} w-full`} /></label>
        <ul className="mt-2 space-y-1 text-sm">
          {contacts.filter((c) => c.toLowerCase().includes(search.trim().toLowerCase())).map((c) => (
            <li key={c} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{c}</span>
              <span className="ms-auto text-xs text-ink-muted">
                owes{" "}<span className="money">{money(openFor(c, "invoice"))}</span>
                {" · "}owed{" "}<span className="money">{money(openFor(c, "bill"))}</span>
              </span>
              <span className="flex w-full flex-wrap gap-1">
                <label className="text-xs">Email <input aria-label={`Email for ${c}`} placeholder="Email" value={contactDetails[c]?.email ?? ""}
                  onChange={(e) => onContactDetail?.(c, "email", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <label className="text-xs">Phone <input aria-label={`Phone for ${c}`} placeholder="Phone" value={contactDetails[c]?.phone ?? ""}
                  onChange={(e) => onContactDetail?.(c, "phone", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <AriaSelect label={`Type for ${c}`} value={contactDetails[c]?.kind ?? "customer"}
                  onChange={(value) => onContactDetail?.(c, "kind", value)}
                  options={[{ value: "customer", label: "Customer" }, { value: "supplier", label: "Supplier" }, { value: "both", label: "Both" }]} />
              </span>
            </li>
          ))}
          {contacts.length === 0 && <li className="text-ink-muted">No contacts yet.</li>}
          {contacts.length > 0 && !contacts.some((c) => c.toLowerCase().includes(search.trim().toLowerCase())) && <li className="text-ink-muted">No contacts match that search.</li>}
        </ul>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Chart of accounts")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">Code <input aria-label="Account code" placeholder="Code" value={code}
            onChange={(e) => setCode(e.target.value)} className={`${inputCls} w-20`} /></label>
          <label className="text-sm">Name <input aria-label="Account name" placeholder="Name" value={name}
            onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
          <AriaSelect label="Account role" value={role} onChange={setRole}
            options={["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
              "tax_payable", "equity", "retained_earnings", "revenue", "expense"].map((r) => ({ value: r, label: accountRoleLabel(r) }))} />
          <button disabled={!code.trim() || !name.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => { onAddAccount(code, name, role); setCode(""); setName(""); }}>Add account</button>
        </div>
        <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
          {[...chart].sort((a, b) => a.code.localeCompare(b.code)).map((a) => (
            <li key={a.code} className="flex items-center gap-3 border-t border-hairline py-1">
              <span className="font-mono text-xs">{a.code}</span>
              <span className={a.archived ? "text-ink-muted line-through" : ""}>{a.name}</span>
              <span className="text-xs text-ink-muted">{accountRoleLabel(a.role)}</span>
              <button aria-label={`${a.archived ? "Restore" : "Archive"} account ${a.code} ${a.name}`} className="ms-auto text-xs underline" onClick={() => onToggleArchive(a.code)}>
                {a.archived ? "Restore" : "Archive"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BankPanel({ lines, accounts, ledgerBalance, cashBalances = [], currency, locale, onImport, onCreateDraft, onCode }: {
  lines: BankLine[]; accounts: string[]; ledgerBalance: bigint; cashBalances?: { account: string; balanceMinor: bigint }[]; currency: CurrencyCode; locale: string;
  onImport: (text: string) => void;
  onCreateDraft: (line: BankLine) => void;
  onCode: (line: BankLine, account: string) => void;
}) {
  const [text, setText] = useState("");
  const [codeAccounts, setCodeAccounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const summary = bankSummary(lines, ledgerBalance);
  const matched = summary.matchedCount;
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
        <label className="w-full max-w-xl text-xs text-ink-muted">Paste statement (example format shown)
        <textarea aria-label="Bank statement CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Example only:\nDate,Description,Amount\n23/12/2026,Client receipt,118000.00"}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          title={!text.trim() ? "Enter text first" : undefined} disabled={!text.trim()}
          onClick={() => { onImport(text); setText(""); }}>Import statement</button>
        <label className="cursor-pointer rounded-md border border-hairline px-3 py-1 text-sm">
          Choose statement file
          <input type="file" accept=".csv,.ofx,.qif,.xml,.sta,.mt940,text/csv,text/plain" className="sr-only"
            aria-label="Bank statement file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(setText); e.target.value = ""; }} />
        </label>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Suggestions</p>
          <p className="mt-1 text-sm text-ink-muted">
            Rule, match and memory suggestions appear in Bank rules and Categorise below,
            with reasons. Nothing posts without your review.
          </p>
        </div>
      </div>
      {cashBalances.length > 0 && (
        <ul aria-label="Cash and bank balances" className="mt-2 flex flex-wrap gap-2 text-sm">
          {cashBalances.map((c) => (
            <li key={c.account} className="rounded-lg border border-hairline px-3 py-1">
              {c.account} <span className="money font-medium">{money(c.balanceMinor)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        {([["Statement total", summary.statementMinor], ["Ledger bank", summary.ledgerMinor],
          ["Difference", summary.differenceMinor], ["Unmatched total", summary.unmatchedMinor]] as [string, bigint][]).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-hairline px-3 py-2">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money font-medium">{money(value)}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {summary.unmatchedCount === 0 && lines.length
          ? "All statement lines matched. Difference is ledger entries not on this statement, or opening balance."
          : `${summary.unmatchedCount} unmatched ${summary.unmatchedCount === 1 ? "line needs" : "lines need"} review. Difference is ledger bank minus this statement total, so opening balance and entries outside the statement period sit in it.`}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
        Triage queue · unmatched first · CSV, CAMT.053, MT940, OFX
      </p>
      {lines.length === 0 && <p className="mt-1 text-sm text-ink-muted">No bank lines yet. Paste or choose a statement above.</p>}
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
              <span className="ms-auto flex flex-wrap items-center gap-2">
                <AriaSelect label={`Code account ${line.description}`}
                  value={codeAccounts[line.id] ?? accounts[0] ?? ""}
                  onChange={(value) => setCodeAccounts((prev) => ({ ...prev, [line.id]: value }))}
                  options={accounts.map((a) => ({ value: a, label: a }))} />
                <button className="text-xs font-medium underline"
                  onClick={() => onCode(line, codeAccounts[line.id] ?? accounts[0] ?? "")}>
                  Code and post
                </button>
                <button className="text-xs underline" onClick={() => onCreateDraft(line)}>
                  Create journal draft
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WorkQueue({ entries, documents, bankLines, pack, currency, locale, chart, today }: {
  entries: PostedEntry[]; documents: Document[]; bankLines: BankLine[];
  pack: CountryPack; currency: CurrencyCode; locale: string; chart: Account[]; today: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const overdue = documents.filter((d) => d.kind === "invoice" && d.status !== "draft"
    && docBalance(d, pack) > 0n && d.dueDate < today);
  const cash = balancesOf(entries).get("1010 Bank — Main") ?? 0n;
  const profit = plOf(entries, chart).netProfit;
  const empty = entries.length === 0 && documents.length === 0;
  const queue = workQueue(entries, documents, bankLines, pack, today)
    .map((item) => ({ label: item.label, value: money(item.amountMinor) }));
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
          <button className="rounded-md bg-accent px-3 py-1.5 font-medium text-on-accent"
            onClick={() => { window.location.hash = "settings"; }}>1 · Load demo data</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "invoices"; }}>2 · Create an invoice</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "journal"; }}>3 · Post with proof</button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Work queue" className="mt-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-4">
        {([[`Cash at bank (${currency})`, money(cash)], [`Net profit (${currency})`, money(profit)],
          ["Overdue invoices", overdue.length ? String(overdue.length) : "None"],
          ["Posted entries", String(entries.length)]] as [string, string][]).map(([label, value]) => (
          <div key={label} className="bg-paper-raised px-4 py-3">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">Cash movement</h2>
          <p className="text-xs text-ink-muted">Bank account, signed, latest first in activity below</p>
        </div>
        {cashMovement(entries).length === 0
          ? <p className="mt-2 text-sm text-ink-muted">No bank movement posted yet.</p>
          : <div className="mt-3 flex h-24 items-end gap-2" role="img" aria-label="Cash movement chart">
              {cashMovement(entries).map((move) => (
                <div key={move.seq} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <div title={`#${move.seq} ${move.date} ${money(move.amountMinor)}`}
                    className="mx-auto w-full max-w-16 rounded-t"
                    style={{ height: `${move.heightPercent * 0.82}%`, minHeight: "8px",
                      background: move.amountMinor >= 0n ? "var(--brass)" : "var(--proof-bad)" }} />
                  <span className="text-[10px] text-ink-muted">#{move.seq} · {move.date.slice(5)}</span>
                </div>
              ))}
            </div>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Ready for review · overdue first</h2>
        {queue.length === 0
          ? <p className="mt-1 text-sm text-ink-muted">Nothing waiting. Books are clear.</p>
          : <ul className="mt-1 divide-y divide-hairline text-sm">
              {queue.map((q, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[var(--brass)]" aria-hidden />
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
              <span className="shrink-0 text-ink-muted">#{e.seq}</span>
              <span className="shrink-0 whitespace-nowrap">{e.date}</span>
              <span className="min-w-0 flex-1 truncate" title={e.lines[0]?.description || e.lines[0]?.account}>{e.lines[0]?.description || e.lines[0]?.account}</span>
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
            <AriaSelect label={`Opening account ${i + 1}`} value={row.account || "none"}
              onChange={(value) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, account: value === "none" ? "" : value } : r))}
              options={[{ value: "none", label: "Choose account" },
                ...chart.filter((a) => !a.archived).map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
            <label className="text-sm">Amount <input aria-label={`Opening amount ${i + 1}`} placeholder="Signed amount" value={row.amount}
              onChange={(e) => setRows((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
              className={`${inputCls} w-36`} /></label>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setRows((prev) => [...prev, { account: "", amount: "" }])}>Add row</button>
        <button disabled={!rows.some((r) => r.account && r.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onPost(rows)}>Post opening balances</button>
      </div>
    </section>
  );
}

export function InventoryPanel({ items, activity, currency, locale, onAdd, onAdjust, onCount }: {
  items: InventoryItem[]; activity: { at: string; text: string }[]; currency: CurrencyCode; locale: string;
  onAdd: (sku: string, name: string, quantity: string, unitCost: string, unit: string, category: string, location: string) => void;
  onAdjust: (item: InventoryItem, delta: string) => void;
  onCount: (item: InventoryItem, counted: string) => void;
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [deltas, setDeltas] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Inventory" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        Inventory <span className="font-normal text-ink-muted">value {money(inventoryValue(items))}</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Weighted-average unit cost. Quantities support three decimals. {lowStockItems(items).length
          ? `Low stock: ${lowStockItems(items).map((i) => `${i.sku} (${i.quantity})`).join(", ")}`
          : "No low-stock items at 5 or fewer."}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-xs">SKU <input aria-label="Item SKU" placeholder="SKU" value={sku}
          onChange={(e) => setSku(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Name <input aria-label="Item name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-xs">Quantity <input inputMode="decimal" autoComplete="off" aria-label="Item quantity" placeholder="Qty" value={quantity}
          onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-20`} /></label>
        <label className="text-xs">Unit cost <input inputMode="decimal" autoComplete="off" aria-label="Item unit cost" placeholder="Unit cost" value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Unit <input aria-label="Item unit" placeholder="each, kg, litre" value={unit}
          onChange={(e) => setUnit(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Category <input aria-label="Item category" placeholder="Category" value={category}
          onChange={(e) => setCategory(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-xs">Location <input aria-label="Item location" placeholder="Warehouse / shelf" value={location}
          onChange={(e) => setLocation(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!sku.trim() || !name.trim() || !quantity.trim() || !unitCost.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(sku, name, quantity, unitCost, unit, category, location); setSku(""); setName(""); setQuantity(""); setUnitCost(""); setUnit(""); setCategory(""); setLocation(""); }}>
          Add item
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 border-b border-hairline pb-1 text-xs font-semibold text-ink-muted">
        <span>SKU</span><span>Item</span><span>On hand · unit cost</span><span>Value</span>
        <span className="ms-auto">Adjust / count</span>
      </div>
      <ul className="mt-1 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span>
            <span>{item.name}{item.category ? ` · ${item.category}` : ""}{item.location ? ` · ${item.location}` : ""}</span>
            <span className="text-ink-muted">{item.quantity}{item.unit ? ` ${item.unit}` : ""} on hand · {money(item.unitCostMinor)} each</span>
            <span className="money">{money(inventoryValue([item]))}</span>
            <span className="ms-auto flex items-center gap-1">
              <label className="text-xs">Adjust <input aria-label={`Adjust quantity ${item.sku}`} placeholder="+5 or -3"
                value={deltas[item.id] ?? ""}
                onChange={(e) => setDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`Adjust stock ${item.sku}`} disabled={!(deltas[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onAdjust(item, deltas[item.id] ?? "")}>
                Adjust stock
              </button>
              <label className="text-xs">Counted <input aria-label={`Counted quantity ${item.sku}`} placeholder="Counted"
                value={counts[item.id] ?? ""}
                onChange={(e) => setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
              <button aria-label={`Stock count ${item.sku}`} disabled={!(counts[item.id] ?? "").trim()} className="text-xs underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onCount(item, counts[item.id] ?? "")}>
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

