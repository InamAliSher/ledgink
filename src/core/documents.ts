// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
// Invoices and bills: documents that post real journals.
// Invoice: Dr Accounts receivable, Cr Sales, Cr Tax payable.
// Bill: Dr Expense, Dr Tax receivable (same tax account), Cr Accounts payable.
import type { JournalLine } from "./journal";
import { computeTaxLines, taxAccountLabel, type CountryPack } from "./tax";
import { convertMinor } from "./fx";
import { parseMoney, type CurrencyCode } from "./money";

export type DocKind = "invoice" | "bill" | "quote" | "po" | "so";
export type DocStatus = "draft" | "posted" | "part-paid" | "paid";

interface DocLine {
  description: string;
  account: string;
  amountMinor: bigint; // net, positive
  taxCode?: string | undefined;
  itemId?: string | undefined;
  qtyMilli?: number | undefined;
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
  carryingRate?: string | undefined;
  received?: boolean | undefined;
}

export const AR_ACCOUNT = "1100 Accounts receivable";
export const AP_ACCOUNT = "2000 Accounts payable";

export function docNet(doc: Document): bigint {
  return doc.lines.reduce((n, l) => n + l.amountMinor, 0n);
}

function taxDrafts(doc: Document, pack: CountryPack, accounts?: readonly Account[]) {
  const fakeLines: JournalLine[] = doc.lines.map((l, i) => ({
    id: `doc-${i}`, account: l.account, description: l.description,
    amountMinor: doc.kind === "invoice" ? -l.amountMinor : l.amountMinor,
    taxCode: l.taxCode,
  }));
  const { drafts, unknownCodes } = computeTaxLines(fakeLines, pack, accounts);
  if (unknownCodes.length) throw new Error(`Unknown tax code: ${unknownCodes.join(", ")}`);
  return drafts.map((d) => {
    const code = pack.codes.find((c) => c.code === d.taxCode);
    if (code?.kind === "withholding") {
      return { ...d, amountMinor: -d.amountMinor,
        account: taxAccountLabel(accounts, doc.kind === "invoice" ? "withholding_tax_receivable" : "withholding_tax_payable") };
    }
    return d;
  });
}
export function docTax(doc: Document, pack: CountryPack): bigint {
  const drafts = taxDrafts(doc, pack).filter((d) =>
    pack.codes.find((c) => c.code === d.taxCode)?.kind !== "reverse_charge");
  return drafts.reduce((n, d) => n + (d.amountMinor < 0n ? -d.amountMinor : d.amountMinor), 0n);
}
export function docTotal(doc: Document, pack: CountryPack): bigint {
  const drafts = taxDrafts(doc, pack).filter((d) =>
    !pack.codes.find((c) => c.code === d.taxCode)?.inclusive);
  const signed = drafts.reduce((n, d) => n + d.amountMinor, 0n);
  return docNet(doc) + (doc.kind === "invoice" ? -signed : signed);
}
function inclusiveShare(doc: Document, pack: CountryPack, index: number): bigint {
  const drafts = taxDrafts(doc, pack).filter((d) => pack.codes.find((c) => c.code === d.taxCode)?.inclusive);
  // taxDrafts aggregates per code; allocate each code's tax across its
  // lines by amount. The share is signed like the line itself, so a
  // negative (credit) inclusive line carries negative contained tax
  // and the posting still balances; the last line takes the remainder
  // so shares always sum to the group tax exactly.
  let share = 0n;
  for (const d of drafts) {
    const idx = doc.lines.map((l, i) => l.taxCode === d.taxCode ? i : -1).filter((i) => i >= 0);
    const totalAmt = idx.reduce((n, i) => n + doc.lines[i]!.amountMinor, 0n);
    const tax = doc.kind === "invoice" ? -d.amountMinor : d.amountMinor;
    if (!idx.includes(index) || totalAmt === 0n) continue;
    const before = idx.filter((i) => i < index).reduce((n, i) => n + (tax * doc.lines[i]!.amountMinor) / totalAmt, 0n);
    const isLast = idx[idx.length - 1] === index;
    share += isLast ? tax - before : (tax * doc.lines[index]!.amountMinor) / totalAmt;
  }
  return share;
}

/** Line amount excluding any tax contained in it (inclusive codes). */
export function docLineNetMinor(doc: Document, pack: CountryPack, index: number): bigint {
  return doc.lines[index]!.amountMinor - inclusiveShare(doc, pack, index);
}

export interface DocTaxBreakdown {
  taxCode: string | undefined;
  kind: "standard" | "zero" | "exempt" | "out_of_scope" | "reverse_charge" | "withholding" | "none";
  rateBps: number;
  /** Amount excluding VAT: the taxable base for this code. */
  taxableMinor: bigint;
  /** VAT charged on the document for this code, signed like the lines.
   *  Reverse charge charges none here (buyer self-accounts). */
  taxMinor: bigint;
  /** Withholding deducted from the amount payable, signed like the
   *  lines. Withholding is not VAT and never enters taxMinor. */
  withholdingMinor: bigint;
}

/** Per-tax-code breakdown shared by posting totals and UBL export, so
 *  the two can never disagree: docTotal = sum(taxable + tax -
 *  withholding) for invoices and bills alike. */
export function docTaxBreakdown(doc: Document, pack: CountryPack): DocTaxBreakdown[] {
  const drafts = taxDrafts(doc, pack);
  const groups = new Map<string, bigint>();
  for (const l of doc.lines) {
    const key = l.taxCode ?? "";
    groups.set(key, (groups.get(key) ?? 0n) + l.amountMinor);
  }
  return [...groups.entries()].map(([key, amount]) => {
    const code = pack.codes.find((c) => c.code === key);
    const draftSum = drafts.filter((d) => d.taxCode === key)
      .reduce((n, d) => n + d.amountMinor, 0n);
    const signedTax = doc.kind === "invoice" ? -draftSum : draftSum;
    if (!code) return { taxCode: undefined, kind: "none" as const, rateBps: 0,
      taxableMinor: amount, taxMinor: 0n, withholdingMinor: 0n };
    const rateBps = code.components.reduce((n, c) => n + c.rateBps, 0);
    if (code.kind === "withholding") return { taxCode: key, kind: code.kind, rateBps,
      taxableMinor: amount, taxMinor: 0n, withholdingMinor: -signedTax };
    if (code.kind === "reverse_charge") return { taxCode: key, kind: code.kind, rateBps,
      taxableMinor: amount, taxMinor: 0n, withholdingMinor: 0n };
    if (code.inclusive) return { taxCode: key, kind: code.kind, rateBps,
      taxableMinor: amount - signedTax, taxMinor: signedTax, withholdingMinor: 0n };
    return { taxCode: key, kind: code.kind, rateBps,
      taxableMinor: amount, taxMinor: signedTax, withholdingMinor: 0n };
  });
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
  doc: Document, pack: CountryPack, newId: () => string, accounts?: readonly Account[],
): JournalLine[] {
  const total = docTotal(doc, pack);
  const drafts = taxDrafts(doc, pack, accounts);
  const lines: JournalLine[] = [];
  if (doc.kind === "invoice") {
    lines.push({
      id: newId(), account: roleAccountLabel(accounts, "ar_control", AR_ACCOUNT),
      description: `${doc.number} ${doc.contact}`, amountMinor: total,
    });
    doc.lines.forEach((l, i) => {
      const share = inclusiveShare(doc, pack, i);
      lines.push({
        id: newId(), account: l.account || roleAccountLabel(accounts?.filter((a) => /sales/i.test(a.name)), "revenue", "4000 Sales"),
        description: l.description, amountMinor: -(l.amountMinor - share), taxCode: l.taxCode,
      });
    });
    for (const d of drafts) lines.push({ id: newId(), account: d.account,
      description: `${doc.number} tax ${pack.country} ${pack.version}`,
      amountMinor: d.amountMinor, isTaxLine: true, taxCode: d.taxCode });
  } else {
    doc.lines.forEach((l, i) => {
      const share = inclusiveShare(doc, pack, i);
      lines.push({
        id: newId(), account: doc.received ? roleAccountLabel(accounts?.filter((a) => /goods received/i.test(a.name)), "liability", "2010 Goods received not invoiced") : l.account || roleAccountLabel(accounts, "expense", "5000 Rent"),
        description: l.description, amountMinor: l.amountMinor - share, taxCode: l.taxCode,
      });
    });
    for (const d of drafts) lines.push({ id: newId(), account: d.account,
      description: `${doc.number} input tax ${pack.country} ${pack.version}`,
      amountMinor: d.amountMinor, isTaxLine: true, taxCode: d.taxCode });
    lines.push({
      id: newId(), account: roleAccountLabel(accounts, "ap_control", AP_ACCOUNT),
      description: `${doc.number} ${doc.contact}`, amountMinor: -total,
    });
  }
  if (doc.rate && doc.rate !== "1") {
    const converted = lines.map((l) => ({
      ...l,
      description: `${l.description} (${doc.currency ?? ""} @ ${doc.rate})`,
      foreignMinor: l.amountMinor,
      fxRate: doc.rate!,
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
  doc: Document, amountMinor: bigint, bankAccount: string, newId: () => string, accounts?: readonly Account[],
): JournalLine[] {
  if (amountMinor <= 0n) throw new Error("Payment amount must be positive");
  if (doc.kind === "invoice") {
    return [
      { id: newId(), account: bankAccount, description: `Payment ${doc.number} ${doc.contact}`, amountMinor },
      { id: newId(), account: roleAccountLabel(accounts, "ar_control", AR_ACCOUNT), description: `Payment ${doc.number}`, amountMinor: -amountMinor },
    ];
  }
  return [
    { id: newId(), account: roleAccountLabel(accounts, "ap_control", AP_ACCOUNT), description: `Payment ${doc.number} ${doc.contact}`, amountMinor },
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
    received: doc.kind === "po" ? true : doc.received,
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
  pack: CountryPack, currency: CurrencyCode, locale = "en-AU",
): { netMinor: bigint; taxMinor: bigint; totalMinor: bigint; invalid: boolean } {
  let invalid = false;
  const docLines: DocLine[] = lines.map((line) => {
    const parsed = line.amount.trim() ? parseMoney(line.amount, currency, locale) : null;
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
  makeId: () => string, currency: string, accounts?: readonly Account[],
): Promise<{ entry: PostedEntry; document: Document }> {
  if (doc.status !== "draft") throw new Error("Only draft documents can post");
  const { entry } = await postEntry(entries, {
    id: makeId(), idempotencyKey: `doc:${doc.id}`, date: doc.date,
    currency, lines: docPostingLines(doc, pack, makeId, accounts),
  });
  return { entry, document: { ...doc, status: "posted", entrySeq: entry.seq } };
}
