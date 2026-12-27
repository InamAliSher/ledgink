// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";
import { agedPayables, agedReceivables, balanceSheet, profitLoss, taxSummary } from "../../core/reports";
import type { Account } from "../../core/accounts";
import { docBalance, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { amortisation, type LoanRow } from "../../core/loan";
import { dueRecurring, type RecurringInvoice } from "../../core/recurring";
import { isSafePaymentLink, paymentRequestText } from "../../core/payment-link";
import { statement } from "../../core/statements";

const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};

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
        <label className="text-sm">Contact <input aria-label="Timesheet contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
      </div>
      <label className="mt-2 block text-sm">Rows <textarea aria-label="Timesheet rows" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Example: Bookkeeping,7.5,2000"}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button disabled={!contact.trim() || !text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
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
  const [lender, setLender] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  let rows: LoanRow[] = [];
  try {
    const parsedPrincipal = parseMoney(principal, currency);
    if (parsedPrincipal.ok && months) rows = amortisation(parsedPrincipal.amountMinor, Number(rate || 0), Number(months));
  } catch { rows = []; }
  return (
    <section aria-label="Loan amortisation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Loan amortisation")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Lender <input aria-label="Loan lender" placeholder="Lender" value={lender}
          onChange={(e) => setLender(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Principal <input inputMode="decimal" autoComplete="off" aria-label="Loan principal" placeholder="Principal" value={principal}
          onChange={(e) => setPrincipal(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">Rate <input inputMode="decimal" autoComplete="off" aria-label="Loan annual rate percent" placeholder="Rate % p.a." value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Months <input inputMode="decimal" autoComplete="off" aria-label="Loan months" placeholder="Months" value={months}
          onChange={(e) => setMonths(e.target.value)} className={`${inputCls} w-24`} /></label>
      </div>
      {rows.length > 0 && (
        <p className="mt-2 text-sm text-ink-muted">
          {lender.trim() ? `${lender.trim()} · ` : ""}{rows.length} payments · total{" "}
          <span className="money">{money(rows.reduce((a, r) => a + r.paymentMinor, 0n))}</span>
          {" · interest "}<span className="money">{money(rows.reduce((a, r) => a + r.interestMinor, 0n))}</span>
        </p>
      )}
      <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
        {rows.map((r) => (
          <li key={r.month} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>Month {r.month}</span>
            <span>payment <span className="money">{money(r.paymentMinor)}</span></span>
            <span className="text-ink-muted">interest <span className="money">{money(r.interestMinor)}</span></span>
            <span className="text-ink-muted">principal <span className="money">{money(r.principalMinor)}</span></span>
            <span>balance <span className="money">{money(r.balanceMinor)}</span></span>
            <button aria-label={`Post loan payment month ${r.month}`} className="ms-auto text-xs underline" onClick={() => onPostPayment(r)}>Post payment</button>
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
        <div role="dialog" className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink report pack</p>
            <button className="no-print rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setOpen(false)}>Close pack</button>
          </div>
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
      <p className="mt-1 text-sm text-ink-muted">{due.length} due today. Generating creates drafts only. Add needs contact, amount and interval.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Contact <input aria-label="Recurring contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Description <input aria-label="Recurring description" placeholder="Description" value={description}
          onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Amount <input inputMode="decimal" autoComplete="off" aria-label="Recurring amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Every days <input inputMode="decimal" autoComplete="off" aria-label="Recurring interval days" placeholder="Every days" value={interval}
          onChange={(e) => setInterval(e.target.value)} className={`${inputCls} w-24`} /></label>
        <button disabled={!contact.trim() || !amount.trim() || !interval.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => onAdd(contact, description, amount, interval)}>Add recurring</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50" disabled={due.length === 0} title={due.length ? "Generate due drafts" : "Nothing due today"} onClick={onGenerate}>
          Generate due drafts
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.contact} · {r.description}</span>
            <span className="money">{money(r.amountMinor)}</span>
            <span className="text-ink-muted">every {r.intervalDays} days · next {r.nextDate}</span>
            <button aria-label={`Remove recurring ${r.contact} ${r.description}`} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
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
      <label className="mt-2 block text-sm">Your payment link <input aria-label="Your payment link" placeholder="https://…" value={link}
        onChange={(e) => { setLink(e.target.value); localStorage.setItem(companyKey("paymentLink"), e.target.value); }}
        className={`${inputCls} w-full`} /></label>
      {link && !isSafePaymentLink(link) && (
        <p className="mt-1 text-sm text-proof-bad">Link must start with https://</p>
      )}
      {!link && open.length > 0 && (
        <p className="mt-1 text-xs text-ink-muted">Add your https payment link to enable copying.</p>
      )}
      <ul className="mt-2 space-y-1 text-sm">
        {open.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docBalance(d, pack))}</span>
            <button aria-label={`Copy payment request ${d.number}`} className="ms-auto text-xs underline disabled:opacity-50" disabled={!isSafePaymentLink(link)}
              onClick={() => {
                void navigator.clipboard.writeText(paymentRequestText(d, pack, currency, locale, link));
                setCopied(d.number);
              }}>
              {copied === d.number ? "Copied" : "Copy payment request"}
            </button>
          </li>
        ))}
        {open.length === 0 && <li className="text-ink-muted">No posted unpaid invoices. Draft invoices appear here after posting.</li>}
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
  return (
    <section aria-label={title} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="no-print mt-2 flex flex-wrap gap-2">
        <AriaSelect label={`${title} contact`} value={contact || "none"}
          onChange={(value) => setContact(value === "none" ? "" : value)}
          options={[{ value: "none", label: "Choose contact" },
            ...contacts.map((c) => ({ value: c, label: c }))]} />
        {s && (
          <>
            <button aria-label={`${open ? "Hide" : "Preview"} ${title} ${contact}`} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
              onClick={() => setOpen((v) => !v)}>{open ? "Hide" : "Preview"}</button>
            {open && <button aria-label={`Print ${title} ${contact}`} className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => window.print()}>Print / save PDF</button>}
          </>
        )}
      </div>
      {!contact && <p className="mt-1 text-xs text-ink-muted">Choose a contact to preview their statement.</p>}
      {open && s && (
        <div role="dialog" className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">Ledgink statement</p>
            <button className="no-print rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setOpen(false)}>Close statement</button>
          </div>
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

