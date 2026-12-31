// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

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
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("expense");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const roleLabel = (role: string) => !ur ? accountRoleLabel(role) : ({
    cash: "نقد", ar_control: "وصول طلب کنٹرول", inventory: "انوینٹری", fixed_asset: "مقررہ اثاثہ",
    ap_control: "قابلِ ادائیگی کنٹرول", liability: "ذمہ داری", tax_payable: "قابلِ ادائیگی ٹیکس",
    equity: "ایکویٹی", retained_earnings: "محفوظ کمائی", revenue: "آمدنی", expense: "خرچ",
  } as Record<string, string>)[role] ?? accountRoleLabel(role);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const openFor = (c: string, kind: DocKind) => documents
    .filter((d) => d.contact === c && d.kind === kind && d.status !== "draft")
    .reduce((n, d) => n + docBalance(d, pack), 0n);
  return (
    <section aria-label={only === "chart" ? L("Chart of accounts", "کھاتوں کی فہرست") : L("Contacts", "رابطے")} className="mt-4 grid gap-4 md:grid-cols-2">
      {only !== "chart" && <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Contacts")}</h2>
        <p className="mt-1 text-sm text-ink-muted">{L("Balances count posted invoices and bills. Drafts do not move them yet.", "بیلنس میں پوسٹ شدہ انوائس اور بل گنے جاتے ہیں۔ مسودے ابھی انہیں نہیں ہلاتے۔")}</p>
        <div className="mt-2 flex gap-2">
          <label className="text-sm">{L("Contact", "رابطہ")} <input aria-label={L("New contact", "نیا رابطہ")} placeholder={L("New contact", "نیا رابطہ")} value={contact}
            onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
          <button title={!contact.trim() ? L("Enter a contact first", "پہلے رابطہ درج کریں") : undefined} disabled={!contact.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed"
            onClick={() => { onAddContact(contact); setContact(""); }}>{L("Add contact", "رابطہ شامل کریں")}</button>
        </div>
        <label className="mt-2 block text-sm">{L("Search", "تلاش")} <input aria-label={L("Search contacts", "رابطے تلاش کریں")} placeholder={L("Search contacts", "رابطے تلاش کریں")} value={search}
          onChange={(e) => setSearch(e.target.value)} className={`${inputCls} w-full`} /></label>
        <ul className="mt-2 space-y-1 text-sm">
          {contacts.filter((c) => c.toLowerCase().includes(search.trim().toLowerCase())).map((c) => (
            <li key={c} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
              <span>{c}</span>
              <span className="ms-auto text-xs text-ink-muted">
                {L("owes", "واجب")}{" "}<span className="money">{money(openFor(c, "invoice"))}</span>
                {" · "}{L("owed", "واجب الادا")}{" "}<span className="money">{money(openFor(c, "bill"))}</span>
              </span>
              <span className="flex w-full flex-wrap gap-1">
                <label className="text-xs">{L("Email", "ای میل")} <input aria-label={`${L("Email for", "ای میل برائے")} ${c}`} placeholder={L("Email", "ای میل")} value={contactDetails[c]?.email ?? ""}
                  onChange={(e) => onContactDetail?.(c, "email", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <label className="text-xs">{L("Phone", "فون")} <input aria-label={`${L("Phone for", "فون برائے")} ${c}`} placeholder={L("Phone", "فون")} value={contactDetails[c]?.phone ?? ""}
                  onChange={(e) => onContactDetail?.(c, "phone", e.target.value)} className={`${inputCls} text-xs`} /></label>
                <AriaSelect label={`${L("Type for", "قسم برائے")} ${c}`} value={contactDetails[c]?.kind ?? "customer"}
                  onChange={(value) => onContactDetail?.(c, "kind", value)}
                  options={[{ value: "customer", label: L("Customer", "گاہک") }, { value: "supplier", label: L("Supplier", "سپلائر") }, { value: "both", label: L("Both", "دونوں") }]} />
              </span>
            </li>
          ))}
          {contacts.length === 0 && <li className="text-ink-muted">{L("No contacts yet.", "ابھی کوئی رابطہ نہیں۔")}</li>}
          {contacts.length > 0 && !contacts.some((c) => c.toLowerCase().includes(search.trim().toLowerCase())) && <li className="text-ink-muted">{L("No contacts match that search.", "اس تلاش سے کوئی رابطہ نہیں ملتا۔")}</li>}
        </ul>
      </div>}
      {only !== "contacts" && <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Chart of accounts")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">{L("Code", "کوڈ")} <input aria-label={L("Account code", "اکاؤنٹ کوڈ")} placeholder={L("Code", "کوڈ")} value={code}
            onChange={(e) => setCode(e.target.value)} className={`${inputCls} w-20`} /></label>
          <label className="text-sm">{L("Name", "نام")} <input aria-label={L("Account name", "اکاؤنٹ کا نام")} placeholder={L("Name", "نام")} value={name}
            onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
          <AriaSelect label={L("Account role", "اکاؤنٹ کردار")} value={role} onChange={setRole}
            options={["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
              "tax_payable", "equity", "retained_earnings", "revenue", "expense"].map((r) => ({ value: r, label: roleLabel(r) }))} />
          <button disabled={!code.trim() || !name.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft disabled:cursor-not-allowed"
            onClick={() => { onAddAccount(code, name, role); setCode(""); setName(""); }}>{L("Add account", "اکاؤنٹ شامل کریں")}</button>
        </div>
        <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm">
          {[...chart].sort((a, b) => a.code.localeCompare(b.code)).map((a) => (
            <li key={a.code} className="flex items-center gap-3 border-t border-hairline py-1">
              <span className="font-mono text-xs">{a.code}</span>
              <span className={a.archived ? "text-ink-muted line-through" : ""}>{a.name}</span>
              <span className="text-xs text-ink-muted">{roleLabel(a.role)}</span>
              <button aria-label={`${a.archived ? L("Restore", "بحال کریں") : L("Archive", "محفوظ کریں")} ${L("account", "اکاؤنٹ")} ${a.code} ${a.name}`} className="ms-auto text-xs underline" onClick={() => onToggleArchive(a.code)}>
                {a.archived ? L("Restore", "بحال کریں") : L("Archive", "محفوظ کریں")}
              </button>
            </li>
          ))}
        </ul>
      </div>}
    </section>
  );
}

