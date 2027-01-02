// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import type { CountryPack } from "./tax";
import { fill, makeL } from "../i18n/catalog";
import { formatDate } from "./dates";
import { pluralText } from "../i18n/plurals";
export interface Overdue { doc: Document; daysOverdue: number; balanceMinor: bigint }
export function overdueInvoices(docs: Document[], pack: CountryPack, today: string): Overdue[] {
  const todayMs = Date.parse(today);
  return docs
    .filter((d) => d.kind === "invoice" && d.status !== "draft" && docBalance(d, pack) > 0n)
    .map((doc) => ({ doc, balanceMinor: docBalance(doc, pack),
      daysOverdue: Math.floor((todayMs - Date.parse(doc.dueDate)) / 86400000) }))
    .filter((r) => r.daysOverdue > 0)
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}
export function reminderMailto(row: Overdue, currency: CurrencyCode, locale: string): string {
  const L = makeL(locale);
  const subject = fill(L("Reminder: invoice {number} overdue"), { number: row.doc.number });
  const body = [
    fill(L("Hi {contact},"), { contact: row.doc.contact }), "",
    pluralText(locale, row.daysOverdue, "reminderInvoiceOverdue",
      { number: row.doc.number, date: formatDate(row.doc.dueDate, locale) }),
    fill(L("Balance due: {amount} {currency}."),
      { amount: formatMoney(row.balanceMinor, currency, locale), currency }), "",
    L("Please arrange payment, or let us know if something is wrong."),
    "", L("Sent from Ledgink."),
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
