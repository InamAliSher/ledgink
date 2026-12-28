// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import type { BankLine } from "../../core/bank";

import { categorisedCount, suggestAccount, type BankRule } from "../../core/bank-rules";
import { revaluations, type Revaluation } from "../../core/fx-revaluation";
import { cashflowForecast } from "../../core/cashflow";

import { overdueInvoices, reminderMailto } from "../../core/reminders";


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
        <label className="text-sm">Contains <input aria-label="Rule contains" placeholder="Description contains" value={contains}
          onChange={(e) => setContains(e.target.value)} className={inputCls} /></label>
        <AriaSelect label="Rule account" value={account || "none"}
          onChange={(value) => setAccount(value === "none" ? "" : value)}
          options={[{ value: "none", label: "Account" },
            ...chart.map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
        <button disabled={!contains.trim() || !account}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(contains, account); setContains(""); }}>Add rule</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rules.map((r) => (
          <li key={r.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>“{r.contains}” → {r.account}</span>
            <button aria-label={`Remove rule ${r.contains}`} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
          </li>
        ))}
        {unmatched.map((l) => {
          const suggested = suggestAccount(l, rules);
          return suggested ? (
            <li key={l.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{l.date} {l.description}</span>
              <span className="text-proof-ok">→ {suggested}</span>
              <button aria-label={`Create categorised draft ${l.description}`} className="ms-auto text-xs underline" onClick={() => onCreateDraft(l, suggested)}>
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
        <label className="text-sm">Currency <input aria-label="Revaluation currency" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${inputCls} w-24`} /></label>
        <label className="text-sm">New rate <input inputMode="decimal" autoComplete="off" aria-label="New exchange rate" placeholder="New rate" value={rate}
          onChange={(e) => setRate(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!rate.trim() || rows.length === 0}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => onPost(rows, rate)}>Post revaluation</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.doc.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{r.doc.number} {r.doc.contact}</span>
            <span className={r.diffMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              {r.diffMinor < 0n ? "loss" : "gain"}{" "}<span className="money">{money(r.diffMinor)}</span></span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Enter a new rate to preview open foreign documents.</li>}
      </ul>
    </section>
  );
}

export function CashflowPanel({ documents, pack, currency, locale, openingMinor = 0n }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string; openingMinor?: bigint | undefined;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const rows = cashflowForecast(documents, pack, new Date().toISOString().slice(0, 10));
  let running = openingMinor;
  return (
    <section aria-label="Cashflow forecast" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Cashflow forecast · next 4 weeks · in, out, net")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Posted and draft invoices and bills by due date, running from cash at bank.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => { running += r.netMinor; return (
          <li key={r.label} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.label}</span>
            <span className="text-proof-ok">in{" "}<span className="money">{money(r.inMinor)}</span></span>
            <span className="text-proof-bad">out{" "}<span className="money">{money(r.outMinor)}</span></span>
            <span className="ms-auto">net{" "}<span className="money">{money(r.netMinor)}</span>
              {" "}· running{" "}<span className="money">{money(running)}</span></span>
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
      <label className="mt-2 block text-sm">Journal CSV <textarea aria-label="Journal CSV" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder="Date,Account,Description,Debit,Credit"
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button title={!text.trim() ? "Enter text first" : undefined} disabled={!text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onImport(text)}>Load as draft</button>
      {!text.trim() && <span className="ms-2 text-xs text-ink-muted">Paste a journal CSV first.</span>}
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
        <label className="text-sm">Company <input aria-label="New company name" placeholder="New company" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? "Enter a name first" : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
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
            <a aria-label={`Send reminder draft ${r.doc.number}`} className="ms-auto text-xs underline" href={reminderMailto(r, currency, locale)}>
              Send reminder draft
            </a>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">Nothing overdue. </li>}
      </ul>
    </section>
  );
}

