// SPDX-License-Identifier: Apache-2.0
import { docBalance, docTotal, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import type { CountryPack } from "./tax";
export function documentMailto(doc: Document, pack: CountryPack, currency: CurrencyCode, locale: string): string {
  const kind = { invoice: "Invoice", bill: "Bill", quote: "Quote", po: "Purchase order", so: "Sales order" }[doc.kind];
  const subject = `${kind} ${doc.number} from Ledgink`;
  const lines = doc.lines.map((l) => `- ${l.description}: ${formatMoney(l.amountMinor, currency, locale)}`).join("\n");
  const body = [
    `Hi ${doc.contact},`, "",
    `${kind} ${doc.number}, issued ${doc.date}, due ${doc.dueDate}.`, "",
    lines, "",
    `Total: ${formatMoney(docTotal(doc, pack), currency, locale)} ${currency}`,
    `Balance due: ${formatMoney(docBalance(doc, pack), currency, locale)} ${currency}`, "",
    "Sent from Ledgink. Double-entry books in permanent ink.",
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
