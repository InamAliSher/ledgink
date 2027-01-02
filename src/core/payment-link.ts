// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import { formatDate } from "./dates";
import { fill, makeL } from "../i18n/catalog";
import type { CountryPack } from "./tax";
export function isSafePaymentLink(link: string): boolean {
  // No embedded credentials: the link is stored on the device and copied
  // into payment requests, so user:pass@ must never ride along. Whitespace
  // and control characters are refused too; URL parsing would silently
  // strip some of them and copy a different link than the one shown.
  if (!link || link.length > 2048 || /\s/.test(link) || [...link].some((ch) => { const c = ch.codePointAt(0) ?? 0; return c < 0x20 || c === 0x7f; })) return false;
  try {
    const url = new URL(link);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}
/** Only a safe link may be restored from storage. A credential-bearing
 *  or otherwise unsafe stored value is treated as absent so it is
 *  never shown again or copied into a payment request. */
export const storedPaymentLink = (raw: string | null): string =>
  raw && isSafePaymentLink(raw) ? raw : "";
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
