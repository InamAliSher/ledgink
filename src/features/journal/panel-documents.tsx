// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";
import { TrapDialog } from "../../ui/TrapDialog";

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { docBalance, docStatus, docTotal, previewTotals, type DocKind, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { documentMailto } from "../../core/email-draft";
import { formatDate } from "../../core/dates";

export function Documents({ documents, pack, currency, locale, contacts, accounts = [], company = "", initialKind = "invoice", onCreate, onPost, onPay, onCreditNote, onVoidDraft, onConvert }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  contacts: string[]; accounts?: string[]; company?: string; initialKind?: DocKind;
  onCreate: (kind: DocKind, contact: string, lines: { description: string; amount: string; taxCode: string; account?: string | undefined }[], docCurrency: string, rate: string) => void;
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
  const [view, setView] = useState<"existing" | "new">("existing");
  const [docSearch, setDocSearch] = useState("");
  const sectionKinds: DocKind[] = initialKind === "bill" ? ["bill"]
    : initialKind === "quote" ? ["quote", "so", "po"] : ["invoice"];
  const visibleDocs = documents.filter((doc) =>
    sectionKinds.includes(doc.kind)
    && (statusTab === "all" || docStatus(doc, pack) === statusTab)
    && (!docSearch || `${doc.number} ${doc.contact}`.toLowerCase().includes(docSearch.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number));
  const [rate, setRate] = useState("");
  const [account, setAccount] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const kindLabel = (k: DocKind) => ({ invoice: L("Invoice"), bill: L("Bill"), quote: L("Quote"), so: L("Sales order"), po: L("Purchase order") })[k];
  const statusLabel = (st: string) => ({ all: L("all"), draft: L("draft"), open: L("open"), "part-paid": L("part-paid"), paid: L("paid"), overdue: L("overdue") } as Record<string,string>)[st] ?? st;
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={initialKind === "bill" ? L("Bills") : initialKind === "quote" ? L("Quotes and orders") : L("Invoices")} className="mt-4 flex flex-col rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-semibold">{initialKind === "bill" ? L("Bills") : initialKind === "quote" ? L("Quotes and orders") : L("Invoices")}</h2>
        <div role="tablist" aria-label={L("Documents view")} className="ms-auto flex rounded-full border border-hairline p-0.5">
          <button role="tab" aria-selected={view === "existing"} onClick={() => setView("existing")}
            className={`rounded-full px-3 py-1 text-xs ${view === "existing" ? "bg-accent font-medium text-on-accent" : ""}`}>
            {L("Existing")} ({documents.filter((d) => sectionKinds.includes(d.kind)).length})
          </button>
          <button role="tab" aria-selected={view === "new"} onClick={() => setView("new")}
            className={`rounded-full px-3 py-1 text-xs ${view === "new" ? "bg-accent font-medium text-on-accent" : ""}`}>
            {ur ? `نیا ${kindLabel(initialKind)}` : `New ${initialKind === "quote" ? "quote or order" : initialKind}`}
          </button>
        </div>
      </div>
      {view === "new" && (<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
        <AriaSelect label={L("Document kind")} value={kind}
          onChange={(value) => setKind(value as DocKind)}
          options={sectionKinds.map((k) => ({ value: k, label: kindLabel(k) }))} />
        <AriaSelect label={L("Document account")} value={account}
          onChange={(value) => setAccount(value)}
          options={[{ value: "", label: L("Default account") }, ...accounts.map((a) => ({ value: a, label: a }))]} />
        <label className="text-xs text-ink-muted">{L("Contact")} <input aria-label={L("Contact")} placeholder={L("Contact")} value={contact} list="ledgink-contacts"
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
        <datalist id="ledgink-contacts">{contacts.map((c) => <option key={c} value={c} />)}</datalist>
        {docLines.map((line, i) => (
          <span key={i} className="flex flex-wrap gap-2">
            <label className="text-xs text-ink-muted">{L("Description")} <input aria-label={i === 0 ? L("Document description") : ur ? `دستاویز تفصیل ${i + 1}` : `Document description ${i + 1}`}
              placeholder={L("Description")} value={line.description}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, description: e.target.value } : l))}
              className={inputCls} /></label>
            <label className="text-xs text-ink-muted">{L("Amount")} <input aria-label={i === 0 ? L("Document amount") : ur ? `دستاویز رقم ${i + 1}` : `Document amount ${i + 1}`}
              placeholder={L("Amount (net)")} value={line.amount}
              onChange={(e) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, amount: e.target.value } : l))}
              className={`${inputCls} w-32`} /></label>
            <AriaSelect label={i === 0 ? L("Document tax code") : ur ? `دستاویز ٹیکس کوڈ ${i + 1}` : `Document tax code ${i + 1}`}
              value={line.taxCode || "none"}
              onChange={(value) => setDocLines((prev) => prev.map((l, j) => j === i ? { ...l, taxCode: value === "none" ? "" : value } : l))}
              options={[{ value: "none", label: L("No tax") }, ...pack.codes.map((c) => ({ value: c.code, label: c.code }))]} />
            {docLines.length > 1 && (
              <button className="rounded-md border border-hairline px-2 py-1 text-sm"
                aria-label={ur ? `لائن ${i + 1} حذف کریں` : `Remove line ${i + 1}`}
                onClick={() => setDocLines((prev) => prev.filter((_, j) => j !== i))}>{L("Remove line")}</button>
            )}
          </span>
        ))}
        <button className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft"
          onClick={() => setDocLines((prev) => [...prev, { description: "", amount: "", taxCode: "" }])}>
          {L("Add line")}
        </button>
        <label className="text-xs text-ink-muted">{L("Currency")} <input aria-label={L("Document currency")} placeholder={L("Blank = base")} value={docCurrency}
          onChange={(e) => setDocCurrency(e.target.value.toUpperCase())} className={`${inputCls} w-28`} /></label>
        <label className="text-xs text-ink-muted">{L("Rate")} <input inputMode="decimal" autoComplete="off" aria-label={L("Exchange rate")} placeholder={L("Rate to base")} value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <button disabled={!contact.trim() || !docLines.some((l) => l.amount.trim())}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
          onClick={() => { onCreate(kind, contact, docLines.map((l) => ({ ...l, account: account || undefined })), docCurrency, rate); setDocLines([{ description: "", amount: "", taxCode: "" }]); setView("existing"); }}>
          {ur ? `${kindLabel(kind)} شامل کریں` : `Add ${kindLabel(kind).toLowerCase()}`}
        </button>
        {(!contact.trim() || !docLines.some((l) => l.amount.trim())) && (
          <span className="text-xs text-ink-muted">{L("Add a contact and an amount first.")}</span>
        )}
      </div>)}
      {view === "new" && (<div aria-label={L("Live preview")} className="mt-4 max-w-md rounded-lg border border-hairline bg-paper px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{ur ? `${kindLabel(kind)} پیش نظارہ` : `${kind} preview`}</p>
        <p className="mt-2 text-lg font-semibold">{contact || L("Contact name")}</p>
        <ul className="mt-2 divide-y divide-hairline text-sm">
          {docLines.map((line, i) => (
            <li key={i} className="flex py-1.5">
              <span>{line.description || L("Line description")}</span>
              <span className="money ms-auto">{line.amount || "0.00"}</span>
            </li>
          ))}
        </ul>
        {(() => { const totals = previewTotals(docLines, pack, currency); return (
          <div className="mt-2 space-y-1 border-t border-hairline pt-2 text-sm">
            <p>{L("Subtotal")} <span className="money float-end">{money(totals.netMinor)}</span></p>
            <p>{L("Tax")} <span className="money float-end">{money(totals.taxMinor)}</span></p>
            <p className="font-semibold">{L("Total")} ({docCurrency || currency})
              <span className="money float-end">{money(totals.totalMinor)}</span></p>
            {totals.invalid && <p className="text-warning">{L("Check amounts: one line is not a valid amount.")}</p>}
            <p className="text-xs text-ink-muted">
              {company ? (ur ? `${company} سے · ` : `From ${company} · `) : ""}{L("Number assigned on save · due date shown below")}
            </p>
          </div> ); })()}
      </div>)}
      {view === "existing" && (<>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
        {(["all", "draft", "open", "part-paid", "paid", "overdue"] as const).map((tab) => (
          <button key={tab} aria-pressed={statusTab === tab} onClick={() => setStatusTab(tab)}
            className={`rounded-full border border-hairline px-3 py-1 text-xs capitalize ${statusTab === tab ? "bg-accent font-medium text-on-accent" : ""}`}>
            {statusLabel(tab)}
          </button>
        ))}
        <label className="ms-auto text-xs text-ink-muted">{L("Search")}
          <input aria-label={L("Search documents")} value={docSearch}
            onChange={(e) => setDocSearch(e.target.value)}
            className="ms-1 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
        </label>
      </div>
      {visibleDocs.length === 0 && <p className="mt-2 text-sm text-ink-muted">{L("No documents match. Use the New tab to create one.")}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {visibleDocs.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{doc.number}</span>
            <span>{doc.contact}</span>
            <span className="text-ink-muted">{formatDate(doc.date, locale)} · {L("due")}{" "}{formatDate(doc.dueDate, locale)}</span>
            <span className="money">{doc.currency ? `${doc.currency} ` : ""}{money(docTotal(doc, pack))}{doc.rate ? ` @ ${doc.rate}` : ""}</span>
            <span className="text-xs text-ink-muted">
              {statusLabel(docStatus(doc, pack))}{docStatus(doc, pack) !== "draft" && docStatus(doc, pack) !== "paid"
                ? ur ? ` · بیلنس ${money(docBalance(doc, pack))}` : ` · balance ${money(docBalance(doc, pack))}` : ""}
            </span>
            <span className="ms-auto flex gap-2">
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button aria-label={ur ? `${doc.number} کو ${doc.kind === "po" ? "بل" : "انوائس"} میں بدلیں` : `Convert ${doc.number} to ${doc.kind === "po" ? "bill" : "invoice"}`} className="text-xs underline" onClick={() => onConvert(doc)}>
                  {ur ? `${doc.kind === "po" ? "بل" : "انوائس"} میں بدلیں` : `Convert to ${doc.kind === "po" ? "bill" : "invoice"}`}
                </button>
              )}
              {doc.status === "draft" && doc.kind !== "quote" && doc.kind !== "po" && doc.kind !== "so" && (
                <>
                  <button aria-label={ur ? `${doc.number} پوسٹ کریں` : `Post ${doc.number}`} className="text-xs underline" onClick={() => onPost(doc)}>{L("Post")}</button>
                  <button aria-label={ur ? `مسودہ ${doc.number} منسوخ کریں` : `Void draft ${doc.number}`} className="text-xs underline" onClick={() => onVoidDraft(doc)}>{L("Void draft")}</button>
                </>
              )}
              {(doc.kind === "quote" || doc.kind === "po" || doc.kind === "so") && (
                <button aria-label={ur ? `${doc.number} منسوخ کریں` : `Void ${doc.number}`} className="text-xs underline" onClick={() => onVoidDraft(doc)}>{L("Void")}</button>
              )}
              <button aria-label={ur ? `${doc.number} پرنٹ کریں` : `Print ${doc.number}`} className="text-xs underline" onClick={() => setPrinting(doc)}>{L("Print")}</button>
              <a aria-label={ur ? `${doc.number} ای میل مسودہ` : `Email draft ${doc.number}`} className="text-xs underline" href={documentMailto(doc, pack, currency, locale)}>{L("Email draft")}</a>
              {doc.kind === "invoice" && doc.status !== "draft" && !doc.number.startsWith("CN-") && (
                <button aria-label={ur ? `${doc.number} کے لیے کریڈٹ نوٹ` : `Credit note for ${doc.number}`} className="text-xs underline" onClick={() => onCreditNote(doc)}>{L("Credit note")}</button>
              )}
              {doc.status !== "draft" && docBalance(doc, pack) > 0n && (
                <span className="flex items-center gap-1">
                  <label className="text-xs">{L("Amount")} <input aria-label={ur ? `ادائیگی رقم ${doc.number}` : `Payment amount ${doc.number}`} placeholder={L("Full balance")}
                    value={payAmounts[doc.id] ?? ""}
                    onChange={(e) => setPayAmounts((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    className="w-24 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
                  {doc.currency && (
                    <label className="text-xs">{L("Rate")} <input aria-label={ur ? `ادائیگی شرح ${doc.number}` : `Payment rate ${doc.number}`} placeholder={L("Pay rate")}
                      value={payRates[doc.id] ?? ""}
                      onChange={(e) => setPayRates((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                      className="w-20 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs" /></label>
                  )}
                  <button aria-label={ur ? `${doc.kind === "invoice" ? "وصولی درج کریں" : "ادائیگی درج کریں"} ${doc.number}` : `${doc.kind === "invoice" ? L("Record receipt") : L("Record payment")} ${doc.number}`} className="text-xs underline" onClick={() => onPay(doc, payAmounts[doc.id] ?? "", payRates[doc.id] ?? "")}>
                    {doc.kind === "invoice" ? L("Record receipt") : L("Record payment")}
                  </button>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      </>)}
      {printing && (
        <TrapDialog label={ur ? `${printing.number} پرنٹ کریں` : `Print ${printing.number}`} onClose={() => setPrinting(null)} className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <button aria-label={ur ? `پرنٹ ${printing.number} بند کریں` : `Close print ${printing.number}`} className="no-print float-end text-sm underline" onClick={() => setPrinting(null)}>{L("Close")}</button>
          <p className="text-xs uppercase tracking-wide text-ink-muted">{company || "Ledgink"}</p>
          <h3 className="mt-1 text-2xl font-semibold">
            {{ invoice: L("Tax invoice"), bill: kindLabel("bill"), quote: kindLabel("quote"), po: kindLabel("po"), so: kindLabel("so") }[printing.kind]} {printing.number}
          </h3>
          <p className="mt-2 text-sm">{printing.contact}</p>
          <p className="text-sm text-ink-muted">{L("Issued")} {formatDate(printing.date, locale)} · {L("Due")} {formatDate(printing.dueDate, locale)}</p>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {printing.lines.map((l, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="py-1">{l.description}{l.taxCode ? ` (${l.taxCode})` : ""}</td>
                  <td className="money py-1 text-end">{money(l.amountMinor)}</td>
                </tr>
              ))}
              <tr className="border-t border-hairline font-semibold">
                <td className="py-1">{L("Total")} {currency}</td>
                <td className="money py-1 text-end">{money(docTotal(printing, pack))}</td>
              </tr>
              <tr>
                <td className="py-1">{L("Balance due")}</td>
                <td className="money py-1 text-end">{money(docBalance(printing, pack))}</td>
              </tr>
            </tbody>
          </table>
          <div className="no-print mt-4 flex gap-2">
            <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
              onClick={() => window.print()}>{L("Print / save PDF")}</button>
            <button aria-label={ur ? `پرنٹ ${printing.number} بند کریں` : `Close print ${printing.number}`} className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => setPrinting(null)}>{L("Close")}</button>
          </div>
        </TrapDialog>
      )}
    </section>
  );
}

