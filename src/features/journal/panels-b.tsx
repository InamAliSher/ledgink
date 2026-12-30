// SPDX-License-Identifier: Apache-2.0

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { docBalance, docStatus, docTotal, previewTotals, type DocKind, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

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
    <section aria-label={initialKind === "bill" ? "Bills" : initialKind === "quote" ? "Quotes and orders" : "Invoices"} className="mt-4 flex flex-col rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{initialKind === "bill" ? "Bills" : initialKind === "quote" ? "Quotes and orders" : "Invoices"} <span className="font-normal text-ink-muted">· {documents.length} on file · new below</span></h2>
      <div className="order-3 mt-2 flex flex-wrap gap-2">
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
      <div aria-label="Live preview" className="order-4 mt-4 max-w-md rounded-lg border border-hairline bg-paper px-5 py-4 shadow-sm">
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
      <div className="order-1 mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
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
      {visibleDocs.length === 0 && <p className="order-2 mt-2 text-sm text-ink-muted">No documents match. Create one below.</p>}
      <ul className="order-2 mt-2 space-y-1 text-sm">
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

