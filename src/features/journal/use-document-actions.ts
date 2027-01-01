// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import { parseDate, type CalendarDate } from "@internationalized/date";
import { parseMoney, type CurrencyCode } from "../../core/money";
import { postEntry, type PostedEntry } from "../../core/ledger";
import { cogsLines, type InventoryItem } from "../../core/inventory";
import { effectiveLockDate, moduleLockRefusal, type ModuleLocks } from "../../core/module-locks";
import { docBalance, docPostingLines, nextDocNumber, paymentLines, type DocKind, type Document } from "../../core/documents";
import { fxPaymentLines } from "../../core/fx";
import { canPost, type Role } from "../../core/roles";
import { uuidv7 } from "../../core/id";
import type { CountryPack } from "../../core/tax";
import type { Locale } from "../../i18n/catalog";
import { roleAccountLabel, type Account } from "../../core/accounts";

export function useDocumentActions(opts: {
  role: Role; rtl: boolean; locale: Locale; currency: CurrencyCode;
  documents: Document[]; entries: PostedEntry[]; items: InventoryItem[]; accounts?: Account[];
  pack: CountryPack; journalDate: CalendarDate; lockDate: string | null;
  moduleLocks: ModuleLocks;
  setDocuments: Dispatch<SetStateAction<Document[]>>;
  setContacts: Dispatch<SetStateAction<string[]>>;
  setEntries: Dispatch<SetStateAction<PostedEntry[]>>;
  setItems: Dispatch<SetStateAction<InventoryItem[]>>;
  setAnnounce: (text: string) => void; record: (text: string) => void;
}) {
  const { role, rtl, locale, currency, documents, entries, items, accounts, pack, journalDate, lockDate, moduleLocks, setDocuments, setContacts, setEntries, setItems, setAnnounce, record } = opts;
  const createDocument = (kind: DocKind, contact: string,
    rawLines: { description: string; amount: string; taxCode: string; account?: string | undefined; itemId?: string | undefined; qtyMilli?: number | undefined; amountMinor?: bigint | undefined }[],
    docCurrency: string, rate: string, docDate?: string) => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to create documents."); return; }
    if (!contact.trim()) { setAnnounce("Contact is required"); return; }
    const parsedLines = rawLines
      .filter((l) => l.amount.trim())
      .map((l) => ({ ...l, parsed: parseMoney(l.amount, (docCurrency.trim().toUpperCase() || currency) as CurrencyCode) }));
    if (!parsedLines.length || parsedLines.some((l) => l.amountMinor === undefined && (!l.parsed.ok || l.parsed.amountMinor <= 0n))) {
      setAnnounce("Enter a positive net amount on every line");
      return;
    }
    let start = journalDate;
    try { if (docDate) start = parseDate(docDate); } catch { /* keep journal date */ }
    const due = start.add({ days: 30 }).toString();
    const doc: Document = {
      id: uuidv7(), number: nextDocNumber(documents, kind), kind,
      contact: contact.trim(), date: start.toString(), dueDate: due,
      lines: parsedLines.map((l) => ({
        description: l.description.trim() || (kind === "invoice" ? "Services" : "Expense"),
        account: l.account || (kind === "invoice" || kind === "quote" ? roleAccountLabel(accounts?.filter((a) => /sales/i.test(a.name)), "revenue", "4000 Sales") : roleAccountLabel(accounts, "expense", "5000 Rent")),
        amountMinor: l.amountMinor ?? (l.parsed.ok ? l.parsed.amountMinor : 0n),
        taxCode: l.taxCode || undefined, itemId: l.itemId, qtyMilli: l.qtyMilli,
      })),
      status: "draft", paidMinor: 0n, entrySeq: null,
      currency: docCurrency.trim() || undefined,
      rate: rate.trim() || undefined,
    };
    setDocuments((prev) => [...prev, doc]);
    setContacts((prev) => prev.includes(doc.contact) ? prev : [...prev, doc.contact]);
    setAnnounce(rtl ? `${doc.number} مسودہ بن گیا` : `${doc.number} created as draft`);
  };
  const postDocument = (doc: Document) => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to post."); return; }
    const refusal = moduleLockRefusal("documents", doc.date, lockDate, moduleLocks, locale);
    if (refusal) { setAnnounce(refusal); return; }
    let lines = docPostingLines(doc, pack, uuidv7, accounts);
    if (doc.kind === "invoice") {
      try {
        for (const l of doc.lines) if (l.itemId) {
          const item = items.find((i) => i.id === l.itemId);
          if (!item) throw new Error("Invoice item no longer exists");
          lines = [...lines, ...cogsLines(item, (l.qtyMilli ?? 1000) / 1000, uuidv7, accounts)];
        }
      } catch (err) { setAnnounce(err instanceof Error ? err.message : "Stock refused"); return; }
    }
    void postEntry(entries, {
      id: uuidv7(), idempotencyKey: `doc-${doc.id}`, date: doc.date, lockDate: effectiveLockDate("documents", lockDate, moduleLocks),
      currency, lines,
    }).then(({ entry, duplicate }) => {
      if (duplicate) { setAnnounce(`${doc.number} already posted as entry #${entry.seq}`); return; }
      if (doc.kind === "invoice") setItems((prev) => prev.map((i) => { const sold = doc.lines.filter((l) => l.itemId === i.id).reduce((n, l) => n + (l.qtyMilli ?? 1000) / 1000, 0); return sold ? { ...i, quantity: i.quantity - sold } : i; }));
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, status: "posted" as const, entrySeq: entry.seq } : d));
      setAnnounce(rtl ? `${doc.number} اندراج #${entry.seq} کے طور پر پوسٹ ہوا` : `${doc.number} posted as entry #${entry.seq}`); record(`${doc.number} posted as entry #${entry.seq}`);
    }).catch((err: Error) => setAnnounce(err.message));
  };
  const payDocument = (doc: Document, amountText: string, payRate = "") => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to pay."); return; }
    const refusal = moduleLockRefusal("documents", journalDate.toString(), lockDate, moduleLocks, locale);
    if (refusal) { setAnnounce(refusal); return; }
    if (doc.currency && doc.currency !== currency && !payRate.trim()) {
      setAnnounce(rtl ? `${doc.number} غیر ملکی کرنسی میں ہے۔ ادائیگی کی شرح درج کریں، ورنہ رقم غلط کھاتے میں جائے گی۔` : `${doc.number} is in ${doc.currency}. Enter the payment exchange rate first, otherwise the receipt would post at the wrong amount.`);
      return;
    }
    const balance = docBalance(doc, pack);
    let amount = balance;
    if (amountText.trim()) {
      const parsed = parseMoney(amountText, currency);
      if (!parsed.ok || parsed.amountMinor <= 0n || parsed.amountMinor > balance) {
        setAnnounce("Payment must be positive and no more than the balance");
        return;
      }
      amount = parsed.amountMinor;
    }
    void postEntry(entries, {
      id: uuidv7(), idempotencyKey: `pay-${doc.id}-${doc.paidMinor.toString()}`,
      date: journalDate.toString(), lockDate: effectiveLockDate("documents", lockDate, moduleLocks), currency,
      lines: doc.currency && doc.rate && payRate.trim()
        ? fxPaymentLines(doc.kind, doc.number, amount, doc.carryingRate ?? doc.rate, payRate.trim(), uuidv7, accounts)
        : paymentLines(doc, amount, roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), uuidv7, accounts),
    }).then(({ entry, duplicate }) => {
      if (duplicate) { setAnnounce(`${doc.number} payment already recorded as entry #${entry.seq}`); return; }
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, paidMinor: d.paidMinor + amount,
            status: d.paidMinor + amount >= docBalance(d, pack) + d.paidMinor ? "paid" as const : "part-paid" as const } : d));
      setAnnounce(amount === balance ? (rtl ? `${doc.number} مکمل ادا، اندراج #${entry.seq}` : `${doc.number} paid in full, entry #${entry.seq}`) : (rtl ? `${doc.number} جزوی ادائیگی درج، اندراج #${entry.seq}` : `${doc.number} part payment recorded, entry #${entry.seq}`));
    }).catch((err: Error) => setAnnounce(err.message));
  };
  return { createDocument, postDocument, payDocument };
}
