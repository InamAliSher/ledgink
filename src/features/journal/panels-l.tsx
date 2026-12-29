// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { accountRoleLabel, type Account } from "../../core/accounts";
import { docBalance, type DocKind, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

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

