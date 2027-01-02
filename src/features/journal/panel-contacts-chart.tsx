// SPDX-License-Identifier: Apache-2.0

import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListSearch } from "../../ui/ListSearch";
import { ListCapNote } from "../../ui/ListCapNote";
import { compareDisplayNames, fill, matchesLocalisedText, panelTitle, makeL } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";
import { Bidi } from "../../ui/Bidi";

import { accountRoleLabel, type Account } from "../../core/accounts";
import { docBalance, type DocKind, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

export function ContactsChart({ contacts, contactDetails = {}, onContactDetail, documents, pack, currency, locale, chart, onAddContact, onAddAccount, onToggleArchive, only }: {
  contacts: string[]; contactDetails?: Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>;
  onContactDetail?: (name: string, field: string, value: string) => void;
  initialKind?: DocKind; documents: Document[]; pack: CountryPack;
  currency: CurrencyCode; locale: string; chart: Account[];
  onAddContact: (name: string) => void;
  onAddAccount: (code: string, name: string, role: string) => void;
  onToggleArchive: (code: string) => void;
  only?: "contacts" | "chart" | undefined;
}) {
  const [contact, setContact] = useState("");
  const [search, setSearch] = useState("");
  const [chartSearch, setChartSearch] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("expense");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const roleLabel = (role: string) => ({
    cash: L("Cash"), ar_control: L("Receivables control"), inventory: L("Inventory"),
    fixed_asset: L("Fixed asset"), ap_control: L("Payables control"), liability: L("Liability"),
    tax_payable: L("Tax payable"), tax_receivable: L("Tax receivable"),
    withholding_tax_payable: L("Withholding tax payable"),
    withholding_tax_receivable: L("Withholding tax receivable"),
    equity: L("Equity"), retained_earnings: L("Retained earnings"),
    revenue: L("Revenue"), expense: L("Expense"),
  } as Record<string, string>)[role] ?? accountRoleLabel(role);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  // Contact balances in one pass over documents, not one scan per contact.
  const contactBalances = new Map<string, { invoice: bigint; bill: bigint }>();
  for (const d of documents) {
    if (d.status === "draft" || (d.kind !== "invoice" && d.kind !== "bill")) continue;
    const row = contactBalances.get(d.contact) ?? { invoice: 0n, bill: 0n };
    row[d.kind] += docBalance(d, pack);
    contactBalances.set(d.contact, row);
  }
  const openFor = (c: string, kind: DocKind) => contactBalances.get(c)?.[kind === "bill" ? "bill" : "invoice"] ?? 0n;
  const cappedContacts = capList([...contacts].sort(compareDisplayNames(locale)).filter((c) => matchesLocalisedText(locale, search, [c])));
  const cappedChart = capList([...chart].sort((a, b) => compareDisplayNames(locale)(a.code, b.code)).filter((a) => matchesLocalisedText(locale, chartSearch, [a.code, a.name, roleLabel(a.role)])));
  return (
    <section aria-label={only === "chart" ? L("Chart of accounts") : L("Contacts")} className="mt-4 grid gap-4 md:grid-cols-2">
      {only !== "chart" && <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Contacts")}</h2>
        <p className="mt-1 text-sm text-ink-muted">{L("Balances count posted invoices and bills. Drafts do not move them yet.")}</p>
        <div className="mt-2 flex gap-2">
          <label className="text-sm">{L("Contact")} <input maxLength={200} aria-label={L("New contact")} placeholder={L("New contact")} value={contact}
            onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
          <button title={!contact.trim() ? L("Enter a contact first") : undefined} disabled={!contact.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed"
            onClick={() => { onAddContact(contact); setContact(""); }}>{L("Add contact")}</button>
        </div>
        <label className="mt-2 block text-sm">{L("Search")} <input maxLength={200} type="search" autoComplete="off" aria-label={L("Search contacts")} placeholder={L("Search contacts")} value={search}
          onChange={(e) => setSearch(e.target.value)} className={`${inputCls} w-full`} /></label>
        <ul className="mt-2 space-y-1 text-sm">
          {cappedContacts.visible.map((c) => (
            <li key={c} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span><Bidi>{c}</Bidi></span>
              <span className="ms-auto text-xs text-ink-muted">
                {fill(L("owes {amount}"), { amount: money(openFor(c, "invoice")) })}
                {" · "}{fill(L("owed {amount}"), { amount: money(openFor(c, "bill")) })}
              </span>
              <span className="flex w-full flex-wrap gap-1">
                <label className="text-xs">{L("Email")} <input maxLength={254} aria-label={fill(L("Email for {name}"), { name: c })} placeholder={L("Email")} value={contactDetails[c]?.email ?? ""}
                  onChange={(e) => onContactDetail?.(c, "email", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <label className="text-xs">{L("Phone")} <input maxLength={50} aria-label={fill(L("Phone for {name}"), { name: c })} placeholder={L("Phone")} value={contactDetails[c]?.phone ?? ""}
                  onChange={(e) => onContactDetail?.(c, "phone", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <AriaSelect locale={locale} label={fill(L("Type for {name}"), { name: c })} value={contactDetails[c]?.kind ?? "customer"}
                  onChange={(value) => onContactDetail?.(c, "kind", value)}
                  options={[{ value: "customer", label: L("Customer") }, { value: "supplier", label: L("Supplier") }, { value: "both", label: L("Both") }]} />
              </span>
            </li>
          ))}
          {contacts.length === 0 && <li className="text-ink-muted">{L("No contacts yet.")}</li>}
          {contacts.length > 0 && !contacts.some((c) => matchesLocalisedText(locale, search, [c])) && <li className="text-ink-muted">{L("No contacts match that search.")}</li>}
        </ul>
        <ListCapNote capped={cappedContacts} locale={locale} />
      </div>}
      {only !== "contacts" && <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Chart of accounts")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">{L("Code")} <input maxLength={200} aria-label={L("Account code")} placeholder={L("Code")} value={code}
            onChange={(e) => setCode(e.target.value)} className={`${inputCls} w-20`} /></label>
          <label className="text-sm">{L("Name")} <input maxLength={200} aria-label={L("Account name")} placeholder={L("Name")} value={name}
            onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
          <AriaSelect locale={locale} label={L("Account role")} value={role} onChange={setRole}
            options={["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
              "tax_payable", "tax_receivable", "withholding_tax_payable",
              "withholding_tax_receivable", "equity", "retained_earnings", "revenue", "expense"].map((r) => ({ value: r, label: roleLabel(r) }))} />
          <button disabled={!code.trim() || !name.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed"
            onClick={() => { onAddAccount(code, name, role); setCode(""); setName(""); }}>{L("Add account")}</button>
        </div>
        {chart.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Chart of accounts")}`} value={chartSearch} onChange={setChartSearch} />}
        <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
          {cappedChart.visible.map((a) => (
            <li key={a.code} className="flex items-center gap-3 border-t border-hairline py-1">
              <span className="font-mono text-xs">{a.code}</span>
              <span className={a.archived ? "text-ink-muted line-through" : ""}>{a.name}</span>
              <span className="text-xs text-ink-muted">{roleLabel(a.role)}</span>
              <button aria-label={fill(a.archived ? L("Restore account {code} {name}") : L("Archive account {code} {name}"), { code: a.code, name: a.name })} className="ms-auto text-xs underline" onClick={() => onToggleArchive(a.code)}>
                {a.archived ? L("Restore") : L("Archive")}
              </button>
            </li>
          ))}
        </ul>
        <ListCapNote capped={cappedChart} locale={locale} />
      </div>}
    </section>
  );
}

