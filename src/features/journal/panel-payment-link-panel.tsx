// SPDX-License-Identifier: Apache-2.0

import {panelTitle, makeL, fill, matchesLocalisedText } from "../../i18n/catalog";
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { docBalance, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";

import { isSafePaymentLink, paymentRequestText, storedPaymentLink } from "../../core/payment-link";
import { companyScopedKey } from "../../core/companies";
import { readStored, removeStored, writeStored } from "../../core/prefs";



const companyKey = (name: string) => companyScopedKey(name, readStored("ledgink.activeCompany"));

export function PaymentLinkPanel({ documents, pack, currency, locale }: {
  documents: Document[]; pack: CountryPack; currency: CurrencyCode; locale: string;
}) {
  const L = makeL(locale);
  const [link, setLink] = useState(() => storedPaymentLink(readStored(companyKey("paymentLink"))));
  const [copied, setCopied] = useState("");
  const [copyFailed, setCopyFailed] = useState(false);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const [search, setSearch] = useState("");
  const open = documents.filter((d) => d.kind === "invoice" && d.status !== "draft")
    .map((d) => ({ d, balance: docBalance(d, pack) })).filter((r) => r.balance > 0n);
  const capped = capList(open.filter((r) => matchesLocalisedText(locale, search, [r.d.number, r.d.contact])));
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Payment links")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payment link")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Paste your own https payment link from your provider. Ledgink never takes payments or a cut.")}
      </p>
      <label className="mt-2 block text-sm">{L("Your payment link")} <input maxLength={2048} aria-label={L("Your payment link")} placeholder="https://…" value={link}
        onChange={(e) => { const value = e.target.value; setLink(value);
          // Persist only a safe link: credentials or an unsafe value
          // being typed must never reach storage.
          if (isSafePaymentLink(value)) writeStored(companyKey("paymentLink"), value);
          else removeStored(companyKey("paymentLink")); }}
        className={`${inputCls} w-full`} /></label>
      {link && !isSafePaymentLink(link) && (
        <p className="mt-1 text-sm text-proof-bad">{L("Link must start with https://")}</p>
      )}
      {!link && open.length > 0 && (
        <p className="mt-1 text-xs text-ink-muted">{L("Add your https payment link to enable copying.")}</p>
      )}
      {open.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search invoices")} value={search} onChange={setSearch} />}
      <ul className="mt-2 space-y-1 text-sm">
        {capped.visible.map(({ d, balance }) => (
          <li key={d.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{d.number} · {d.contact}</span>
            <span className="money">{money(balance)}</span>
            <button aria-label={fill(L("Copy payment request {number}"), { number: d.number })} className="ms-auto text-xs underline" disabled={!isSafePaymentLink(link)}
              onClick={async () => {
                // Copied only after the write resolves: clipboard can
                // be unavailable (insecure context) or reject, and a
                // false success would lose the payment request.
                try {
                  if (!navigator.clipboard?.writeText) { setCopied(""); setCopyFailed(true); return; }
                  await navigator.clipboard.writeText(paymentRequestText(d, pack, currency, locale, link));
                  setCopied(d.number); setCopyFailed(false);
                } catch { setCopied(""); setCopyFailed(true); }
              }}>
              {copied === d.number ? L("Copied") : L("Copy payment request")}
            </button>
          </li>
        ))}
        {open.length === 0 && <li className="text-ink-muted">{L("No posted unpaid invoices. Draft invoices appear here after posting.")}</li>}
      </ul>
      {copyFailed && <p role="status" className="mt-1 text-sm text-proof-bad">{L("Copy failed. Copy it manually.")}</p>}
      <ListCapNote capped={capped} locale={locale} />
    </section>
  );
}

