// SPDX-License-Identifier: Apache-2.0
import { compareDisplayNames, fill, makeL } from "../../i18n/catalog";
import { TrapDialog } from "../../ui/TrapDialog";
import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";

import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate } from "../../core/dates";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";
import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { statement } from "../../core/statements";



export function StatementPanel({ documents, pack, currency, locale, kind, title }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
  kind: "invoice" | "bill"; title: string;
}) {
  const L = makeL(locale);
  const contacts = [...new Set(documents.filter((d) => d.kind === kind).map((d) => d.contact))].sort(compareDisplayNames(locale));
  const [contact, setContact] = useState("");
  const [open, setOpen] = useState(false);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const s = contact ? statement(documents, pack, contact, kind) : null;
  return (
    <section aria-label={title} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="no-print mt-2 flex flex-wrap gap-2">
        <AriaSelect locale={locale} label={fill(L("{title} contact"), { title })} value={contact || "none"}
          onChange={(value) => setContact(value === "none" ? "" : value)}
          options={[{ value: "none", label: L("Choose contact") },
            ...contacts.map((c) => ({ value: c, label: c }))]} />
        {s && (
          <>
            <button aria-label={fill(L("{action} {title} {contact}"), { action: open ? L("Hide") : L("Preview"), title, contact })} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
              onClick={() => setOpen((v) => !v)}>{open ? L("Hide") : L("Preview")}</button>
            {open && <button aria-label={fill(L("Print {title} {contact}"), { title, contact })} className="rounded-md border border-hairline px-3 py-1 text-sm"
              onClick={() => window.print()}>{L("Print / save PDF")}</button>}
          </>
        )}
      </div>
      {!contact && <p className="mt-1 text-xs text-ink-muted">{L("Choose a contact to preview their statement.")}</p>}
      {open && s && (
        <TrapDialog label={L("Statement")} onClose={() => setOpen(false)} className="print-area fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised px-6 py-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{L("Ledgink statement")}</p>
            <button className="no-print rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setOpen(false)}>{L("Close statement")}</button>
          </div>
          <h3 className="mt-1 text-2xl font-semibold">{contact}</h3>
          <ul className="mt-3 space-y-1 text-sm">
            {capList(s.rows).visible.map((r) => (
              <li key={r.doc.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
                <span>{formatDate(r.doc.date, locale)} · {r.doc.number}</span>
                <span>{L("total")} <span className="money">{money(r.totalMinor)}</span></span>
                <span className="text-ink-muted">{L("paid")} <span className="money">{money(r.paidMinor)}</span></span>
                <span className="ms-auto">{L("balance")} <span className="money">{money(r.balanceMinor)}</span></span>
              </li>
            ))}
          </ul>
          <ListCapNote capped={capList(s.rows)} locale={locale} />
          <p className="mt-3 flex border-t border-hairline pt-2 text-sm font-semibold">
            {L("Balance due")} <span className="money ms-auto">{money(s.balanceMinor)} {currency}</span>
          </p>
        </TrapDialog>
      )}
    </section>
  );
}

