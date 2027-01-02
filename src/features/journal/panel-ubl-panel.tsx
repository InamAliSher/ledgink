// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL, fill, matchesLocalisedText } from "../../i18n/catalog";
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { type CurrencyCode } from "../../core/money";

import { useState } from "react";

import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";


import { ublInvoice } from "../../core/ubl";



export function UblPanel({ documents, pack, currency, locale = "en-AU" }: {
  locale?: string;
  documents: Document[]; pack: CountryPack; currency: CurrencyCode;
}) {
  const L = makeL(locale);
  const [supplier, setSupplier] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [search, setSearch] = useState("");
  const invoices = documents.filter((d) => d.kind === "invoice");
  const capped = capList(invoices.filter((d) => matchesLocalisedText(locale, search, [d.number, d.contact])));
  const download = (doc: Document) => {
    const blob = new Blob([ublInvoice(doc, pack, supplier || L("My books"), currency, { supplierId: supplierId || undefined, buyerId: buyerId || undefined })], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${doc.number}.xml`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label={L("E-invoice UBL export")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("E-invoice UBL export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("UBL 2.1 Peppol BIS shape. Validate with your access point before sending; party IDs and tax scheme fields may be required.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Business")} <input maxLength={200} aria-label={L("Supplier name")} placeholder={L("Your business name")} value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">{L("Supplier ID")} <input maxLength={200} aria-label={L("Supplier party ID")} placeholder={L("Supplier ID scheme:value")} value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">{L("Buyer ID")} <input maxLength={200} aria-label={L("Buyer party ID")} placeholder={L("Buyer ID scheme:value")} value={buyerId}
          onChange={(e) => setBuyerId(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      </div>
      {(!supplierId.trim() || !buyerId.trim()) && (
        <p className="mt-2 text-sm text-ink-muted">{L("Party IDs are blank. The XML will omit endpoint IDs until you add scheme:value IDs above.")}</p>
      )}
      {invoices.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search invoices")} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {capped.visible.map((d) => (
          <li key={d.id} className="flex gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <button aria-label={fill(L("Download UBL XML {number}"), { number: d.number })} className="ms-auto text-xs underline" onClick={() => download(d)}>{L("Download UBL XML")}</button>
          </li>
        ))}
        {invoices.length === 0 && <li className="text-ink-muted">{L("No invoices yet.")}</li>}
      </ul>
      <ListCapNote capped={capped} locale={locale} />
    </section>
  );
}

