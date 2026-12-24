// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import type { CountryPack } from "./tax";
export function isSafePaymentLink(link: string): boolean {
  try {
    const url = new URL(link);
    return url.protocol === "https:";
  } catch { return false; }
}
export function paymentRequestText(doc: Document, pack: CountryPack, currency: CurrencyCode, locale: string, link: string): string {
  return [
    `Invoice ${doc.number} for ${doc.contact}`,
    `Balance due: ${formatMoney(docBalance(doc, pack), currency, locale)} ${currency}, due ${doc.dueDate}`,
    `Pay here: ${link}`,
  ].join("\n");
}
