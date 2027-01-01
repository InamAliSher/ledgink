// SPDX-License-Identifier: Apache-2.0
import type { BankLine } from "./bank";
import { docBalance, type Document } from "./documents";
import { accountBalances, type PostedEntry } from "./ledger";
import { taxAccountLabel, type CountryPack } from "./tax";
import type { Account } from "./accounts";

export interface WorkItem { label: string; amountMinor: bigint; dueDate: string; section: string }

/** Everything waiting, overdue first: invoices, bills, drafts, bank, tax. */
export function workQueue(
  entries: readonly PostedEntry[], documents: readonly Document[],
  bankLines: readonly BankLine[], pack: CountryPack, today: string,
  accounts?: readonly Account[],
): WorkItem[] {
  const byDue = (a: Document, b: Document) => a.dueDate.localeCompare(b.dueDate);
  const overdue = documents
    .filter((d) => d.kind === "invoice" && d.status !== "draft" && docBalance(d, pack) > 0n && d.dueDate < today)
    .sort(byDue)
    .map((d) => ({ label: `Chase overdue invoice ${d.number} · ${d.contact}`, amountMinor: docBalance(d, pack), dueDate: d.dueDate, section: "invoices" }));
  const bills = documents
    .filter((d) => d.kind === "bill" && d.status !== "draft" && docBalance(d, pack) > 0n)
    .sort(byDue)
    .map((d) => ({ label: `Pay bill ${d.number} · ${d.contact}`, amountMinor: docBalance(d, pack), dueDate: d.dueDate, section: "bills" }));
  const drafts = documents
    .filter((d) => d.status === "draft")
    .sort(byDue)
    .map((d) => ({ label: `Review draft ${d.kind} ${d.number} · ${d.contact}`, amountMinor: docBalance(d, pack), dueDate: d.dueDate, section: d.kind === "bill" ? "bills" : "invoices" }));
  const bank = bankLines
    .filter((l) => l.matchedEntrySeq === null)
    .slice(0, 5)
    .map((l) => ({ label: `Review bank line · ${l.description}`, amountMinor: l.amountMinor, dueDate: l.date, section: "bank" }));
  const taxPayable = -(accountBalances(entries).get(taxAccountLabel(accounts, "tax_payable")) ?? 0n);
  const tax = taxPayable > 0n
    ? [{ label: "Tax payable balance to review", amountMinor: taxPayable, dueDate: today, section: "tax" }]
    : [];
  return [...overdue, ...bills, ...drafts, ...bank, ...tax];
}
