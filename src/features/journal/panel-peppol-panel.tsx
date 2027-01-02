// SPDX-License-Identifier: Apache-2.0

import { fill, panelTitle, makeL } from "../../i18n/catalog";
import { formatPercent } from "../../core/dates";

import { useState } from "react";

import { type Document } from "../../core/documents";

import { peppolReadiness, peppolScore } from "../../core/peppol";


export function PeppolPanel({ documents, locale = "en-AU" }: { documents: Document[]; locale?: string }) {
  const L = makeL(locale);
  const [supplier, setSupplier] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const doc = documents.find((d) => d.kind === "invoice");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const checks = doc ? peppolReadiness(doc, supplier, supplierId, buyerId) : [];
  return (
    <section aria-label={L("Peppol readiness")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Peppol readiness check")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Supplier")} <input maxLength={200} aria-label={L("Peppol supplier name")} placeholder={L("Supplier name")} value={supplier}
          onChange={(e) => setSupplier(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Supplier ID")} <input maxLength={200} aria-label={L("Supplier Peppol ID")} placeholder={L("Supplier ID scheme:value")} value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">{L("Buyer ID")} <input maxLength={200} aria-label={L("Buyer Peppol ID")} placeholder={L("Buyer ID scheme:value")} value={buyerId}
          onChange={(e) => setBuyerId(e.target.value)} className={inputCls} /></label>
      </div>
      {doc ? (
        <>
          <p className="mt-2 text-sm">{fill(L("Readiness for {number}:"), { number: doc.number })} <strong>{formatPercent(peppolScore(checks), locale, 0)}</strong></p>
          <ul className="mt-1 space-y-1 text-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-x-2 border-t border-hairline py-1">
                <span className={c.ok ? "text-proof-ok" : "text-proof-bad"}>{c.ok ? L("Ready") : L("Missing")}</span>
                <span>{L(c.label)}</span><span className="ms-auto text-ink-muted">{L(c.hint)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mt-2 text-sm text-ink-muted">{L("Create an invoice first.")}</p>}
    </section>
  );
}

