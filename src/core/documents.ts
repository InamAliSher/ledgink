// SPDX-License-Identifier: Apache-2.0
// Invoices and bills: documents that post real journals.
// Invoice: Dr Accounts receivable, Cr Sales, Cr Tax payable.
// Bill: Dr Expense, Dr Tax receivable (same tax account), Cr Accounts payable.
import type { JournalLine } from "./journal";
import { computeTaxLines, type CountryPack } from "./tax";
import { convertMinor } from "./fx";
import { parseMoney, type CurrencyCode } from "./money";

export type DocKind = "invoice" | "bill" | "quote" | "po" | "so";
export type DocStatus = "draft" | "posted" | "part-paid" | "paid";

export interface DocLine {
  description: string;
  account: string;
  amountMinor: bigint; // net, positive
  taxCode?: string | undefined;
}

export interface Document {
  id: string;
  number: string;
  kind: DocKind;
  contact: string;
  date: string;
  dueDate: string;
  lines: DocLine[];
  status: DocStatus;
  paidMinor: bigint;
  entrySeq: number | null;
  currency?: string | undefined;
  rate?: string | undefined;
}

export const AR_ACCOUNT = "1100 Accounts receivable";
export const AP_ACCOUNT = "2000 Accounts payable";

export function docNet(doc: Document): bigint {
  return doc.lines.reduce((n, l) => n + l.amountMinor, 0n);
}

export function docTax(doc: Document, pack: CountryPack): bigint {
  const fakeLines: JournalLine[] = doc.lines.map((l, i) => ({
    id: `doc-${i}`, account: l.account, description: l.description,
    amountMinor: doc.kind === "invoice" ? -l.amountMinor : l.amountMinor,
    taxCode: l.taxCode,
  }));
  const { drafts } = computeTaxLines(fakeLines, pack);
  const tax = drafts.reduce((n, d) => n + d.amountMinor, 0n);
  return tax < 0n ? -tax : tax;
}

export function docTotal(doc: Document, pack: CountryPack): bigint {
  return docNet(doc) + docTax(doc, pack);
}

export function docBalance(doc: Document, pack: CountryPack): bigint {
  return docTotal(doc, pack) - doc.paidMinor;
}

export function docStatus(doc: Document, pack: CountryPack): DocStatus {
  if (doc.status === "draft") return "draft";
  const balance = docBalance(doc, pack);
  if (balance <= 0n) return "paid";
  return doc.paidMinor > 0n ? "part-paid" : "posted";
}

/** Journal lines for posting a document. Balanced by construction. */
export function docPostingLines(
  doc: Document, pack: CountryPack, newId: () => string,
): JournalLine[] {
  const total = docTotal(doc, pack);
  const tax = docTax(doc, pack);
  const lines: JournalLine[] = [];
  if (doc.kind === "invoice") {
    lines.push({
      id: newId(), account: AR_ACCOUNT,
      description: `${doc.number} ${doc.contact}`, amountMinor: total,
    });
    for (const l of doc.lines) {
      lines.push({
        id: newId(), account: l.account || "4000 Sales",
        description: l.description, amountMinor: -l.amountMinor, taxCode: l.taxCode,
      });
    }
    if (tax > 0n) {
      lines.push({
        id: newId(), account: "2100 Tax payable",
        description: `${doc.number} tax ${pack.country} ${pack.version}`,
        amountMinor: -tax, isTaxLine: true,
      });
    }
  } else {
    for (const l of doc.lines) {
      lines.push({
        id: newId(), account: l.account || "5000 Rent",
        description: l.description, amountMinor: l.amountMinor, taxCode: l.taxCode,
      });
    }
    if (tax > 0n) {
      lines.push({
        id: newId(), account: "2100 Tax payable",
        description: `${doc.number} input tax ${pack.country} ${pack.version}`,
        amountMinor: tax, isTaxLine: true,
      });
    }
    lines.push({
      id: newId(), account: AP_ACCOUNT,
      description: `${doc.number} ${doc.contact}`, amountMinor: -total,
    });
  }
  if (doc.rate && doc.rate !== "1") {
    const converted = lines.map((l) => ({
      ...l,
      description: `${l.description} (${doc.currency ?? ""} @ ${doc.rate})`,
      amountMinor: convertMinor(l.amountMinor, doc.rate!),
    }));
    // Per-line rounding can drift a minor unit; the control line absorbs it.
    const drift = -converted.reduce((n, l) => n + l.amountMinor, 0n);
    if (drift !== 0n) {
      const control = doc.kind === "invoice" || doc.kind === "quote" ? 0 : converted.length - 1;
      converted[control] = {
        ...converted[control]!,
        amountMinor: converted[control]!.amountMinor + drift,
      };
    }
    return converted;
  }
  return lines;
}

/** Payment journal: invoice receipt Dr Bank Cr AR; bill payment Dr AP Cr Bank. */
export function paymentLines(
  doc: Document, amountMinor: bigint, bankAccount: string, newId: () => string,
): JournalLine[] {
  if (amountMinor <= 0n) throw new Error("Payment amount must be positive");
  if (doc.kind === "invoice") {
    return [
      { id: newId(), account: bankAccount, description: `Payment ${doc.number} ${doc.contact}`, amountMinor },
      { id: newId(), account: AR_ACCOUNT, description: `Payment ${doc.number}`, amountMinor: -amountMinor },
    ];
  }
  return [
    { id: newId(), account: AP_ACCOUNT, description: `Payment ${doc.number} ${doc.contact}`, amountMinor },
    { id: newId(), account: bankAccount, description: `Payment ${doc.number}`, amountMinor: -amountMinor },
  ];
}

/** Quote becomes an invoice, purchase order becomes a bill.
 *  Lines, contact and tax carry over; numbering is fresh. */
export function convertDocument(
  doc: Document, docs: readonly Document[], newId: string, date: string, dueDate: string,
): Document {
  const kind: DocKind = doc.kind === "po" ? "bill" : "invoice";
  return {
    ...doc, id: newId, kind, number: nextDocNumber(docs, kind),
    date, dueDate, status: "draft", paidMinor: 0n, entrySeq: null,
    lines: doc.lines.map((l) => ({ ...l })),
  };
}

export function nextDocNumber(docs: readonly Document[], kind: DocKind): string {
  const prefix = { invoice: "INV", bill: "BILL", quote: "QTE", po: "PO", so: "SO" }[kind];
  const count = docs.filter((d) => d.kind === kind).length + 1;
  return `${prefix}-${String(count).padStart(4, "0")}`;
}

export interface Allocation { docId: string; amountMinor: bigint }

/** Allocate a payment across a contact's open documents, oldest due first.
 *  Throws when the payment exceeds total open balance: overpayment is
 *  never silently parked. */
export function allocatePayment(
  docs: readonly Document[], contact: string, kind: DocKind,
  amountMinor: bigint, pack: CountryPack,
): Allocation[] {
  if (amountMinor <= 0n) throw new Error("Payment amount must be positive");
  const open = docs
    .filter((d) => d.contact === contact && d.kind === kind && d.status !== "draft")
    .map((d) => ({ doc: d, balance: docBalance(d, pack) }))
    .filter((x) => x.balance > 0n)
    .sort((a, b) => a.doc.dueDate.localeCompare(b.doc.dueDate));
  const totalOpen = open.reduce((n, x) => n + x.balance, 0n);
  if (amountMinor > totalOpen) {
    throw new Error("Payment exceeds open balance for this contact");
  }
  const allocations: Allocation[] = [];
  let remaining = amountMinor;
  for (const { doc, balance } of open) {
    if (remaining === 0n) break;
    const take = remaining < balance ? remaining : balance;
    allocations.push({ docId: doc.id, amountMinor: take });
    remaining -= take;
  }
  return allocations;
}

export function previewTotals(
  lines: readonly { description: string; amount: string; taxCode: string }[],
  pack: CountryPack, currency: CurrencyCode,
): { netMinor: bigint; taxMinor: bigint; totalMinor: bigint; invalid: boolean } {
  let invalid = false;
  const docLines: DocLine[] = lines.map((line) => {
    const parsed = line.amount.trim() ? parseMoney(line.amount, currency) : null;
    if (parsed && !parsed.ok) invalid = true;
    return {
      description: line.description, account: "4000 Sales",
      amountMinor: parsed?.ok ? parsed.amountMinor : 0n,
      taxCode: line.taxCode || undefined,
    };
  });
  const doc: Document = {
    id: "preview", number: "preview", kind: "invoice", contact: "",
    date: "", dueDate: "", lines: docLines, status: "draft", paidMinor: 0n, entrySeq: null,
  };
  return { netMinor: docNet(doc), taxMinor: docTax(doc, pack),
    totalMinor: docTotal(doc, pack), invalid };
}

import { postEntry, type PostedEntry } from "./ledger";
export async function postDocumentAtomic(
  entries: readonly PostedEntry[], doc: Document, pack: CountryPack,
  makeId: () => string, currency: string,
): Promise<{ entry: PostedEntry; document: Document }> {
  if (doc.status !== "draft") throw new Error("Only draft documents can post");
  const { entry } = await postEntry(entries, {
    id: makeId(), idempotencyKey: `doc:${doc.id}`, date: doc.date,
    currency, lines: docPostingLines(doc, pack, makeId),
  });
  return { entry, document: { ...doc, status: "posted", entrySeq: entry.seq } };
}
