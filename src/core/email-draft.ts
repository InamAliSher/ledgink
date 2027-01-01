// SPDX-License-Identifier: Apache-2.0
import { docBalance, docTotal, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import { formatDate } from "./dates";
import { fill, makeL, localiseMessage } from "../i18n/catalog";
import type { CountryPack } from "./tax";
export function documentMailto(doc: Document, pack: CountryPack, currency: CurrencyCode, locale: string): string {
  const L = makeL(locale);
  const kind = L({ invoice: "Invoice", bill: "Bill", quote: "Quote", po: "Purchase order", so: "Sales order" }[doc.kind]);
  const subject = fill(L("{kind} {number} from Ledgink"), { kind, number: doc.number });
  const lines = doc.lines.map((l) => `- ${localiseMessage(locale, l.description)}: ${formatMoney(l.amountMinor, currency, locale)}`).join("\n");
  const body = [
    fill(L("Hi {contact},"), { contact: doc.contact }), "",
    fill(L("{kind} {number}, issued {issued}, due {due}."), {
      kind, number: doc.number,
      issued: formatDate(doc.date, locale), due: formatDate(doc.dueDate, locale),
    }), "",
    lines, "",
    fill(L("Total: {amount} {currency}"), { amount: formatMoney(docTotal(doc, pack), currency, locale), currency }),
    fill(L("Balance due: {amount} {currency}"), { amount: formatMoney(docBalance(doc, pack), currency, locale), currency }), "",
    L("Sent from Ledgink. Double-entry books in permanent ink."),
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
