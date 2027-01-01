// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import { formatDate } from "./dates";
import { fill, makeL } from "../i18n/catalog";
import type { CountryPack } from "./tax";
export function isSafePaymentLink(link: string): boolean {
  try {
    const url = new URL(link);
    return url.protocol === "https:";
  } catch { return false; }
}
export function paymentRequestText(doc: Document, pack: CountryPack, currency: CurrencyCode, locale: string, link: string): string {
  const L = makeL(locale);
  return [
    fill(L("Invoice {number} for {contact}"), { number: doc.number, contact: doc.contact }),
    fill(L("Balance due: {amount} {currency}, due {due}."), {
      amount: formatMoney(docBalance(doc, pack), currency, locale), currency,
      due: formatDate(doc.dueDate, locale),
    }),
    fill(L("Pay here: {link}"), { link }),
  ].join("\n");
}
