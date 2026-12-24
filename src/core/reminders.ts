// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { formatMoney, type CurrencyCode } from "./money";
import type { CountryPack } from "./tax";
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
  const subject = `Reminder: invoice ${row.doc.number} overdue`;
  const body = [
    `Hi ${row.doc.contact},`, "",
    `Invoice ${row.doc.number} was due ${row.doc.dueDate} and is ${row.daysOverdue} days overdue.`,
    `Balance due: ${formatMoney(row.balanceMinor, currency, locale)} ${currency}.`, "",
    "Please arrange payment, or let us know if something is wrong.",
    "", "Sent from Ledgink.",
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
