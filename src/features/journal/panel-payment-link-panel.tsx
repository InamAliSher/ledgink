// SPDX-License-Identifier: Apache-2.0

import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { docBalance, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { isSafePaymentLink, paymentRequestText } from "../../core/payment-link";



const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};

export function PaymentLinkPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const L = makeL(locale);
  const [link, setLink] = useState(() => localStorage.getItem(companyKey("paymentLink")) ?? "");
  const [copied, setCopied] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const open = documents.filter((d) => d.kind === "invoice" && d.status !== "draft" && docBalance(d, pack) > 0n);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Payment links")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payment link")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Paste your own https payment link from your provider. Ledgink never takes payments or a cut.")}
      </p>
      <label className="mt-2 block text-sm">{L("Your payment link")} <input aria-label={L("Your payment link")} placeholder="https://…" value={link}
        onChange={(e) => { setLink(e.target.value); localStorage.setItem(companyKey("paymentLink"), e.target.value); }}
        className={`${inputCls} w-full`} /></label>
      {link && !isSafePaymentLink(link) && (
        <p className="mt-1 text-sm text-proof-bad">{L("Link must start with https://")}</p>
      )}
      {!link && open.length > 0 && (
        <p className="mt-1 text-xs text-ink-muted">{L("Add your https payment link to enable copying.")}</p>
      )}
      <ul className="mt-2 space-y-1 text-sm">
        {open.map((d) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(docBalance(d, pack))}</span>
            <button aria-label={fill(L("Copy payment request {number}"), { number: d.number })} className="ms-auto text-xs underline" disabled={!isSafePaymentLink(link)}
              onClick={() => {
                void navigator.clipboard.writeText(paymentRequestText(d, pack, currency, locale, link));
                setCopied(d.number);
              }}>
              {copied === d.number ? L("Copied") : L("Copy payment request")}
            </button>
          </li>
        ))}
        {open.length === 0 && <li className="text-ink-muted">{L("No posted unpaid invoices. Draft invoices appear here after posting.")}</li>}
      </ul>
    </section>
  );
}

