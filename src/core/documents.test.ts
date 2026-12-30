// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  AR_ACCOUNT, AP_ACCOUNT, convertDocument, docBalance, docNet, docTax, docPostingLines, docStatus, docTotal, nextDocNumber, previewTotals,
  paymentLines, type Document,
} from "./documents";
import { packFor } from "./tax";
import { proofTotals } from "./money";

const pack = packFor("PK");
let n = 0;
const id = () => `id-${++n}`;

const invoice: Document = {
  id: "d1", number: "INV-0001", kind: "invoice", contact: "Acme",
  date: "2026-12-24", dueDate: "2027-01-23",
  lines: [{ description: "Bookkeeping", account: "4000 Sales", amountMinor: 10000000n, taxCode: "GST18" }],
  status: "draft", paidMinor: 0n, entrySeq: null,
};
const bill: Document = {
  ...invoice, id: "d2", number: "BILL-0001", kind: "bill", contact: "Landlord",
  lines: [{ description: "Rent", account: "5000 Rent", amountMinor: 5000000n, taxCode: "GST18" }],
};

describe("documents", () => {
  it("invoice total includes 18% tax, posting balances", () => {
    expect(docTotal(invoice, pack)).toBe(11800000n);
    const lines = docPostingLines(invoice, pack, id);
    expect(proofTotals(lines).balanced).toBe(true);
    expect(lines[0]?.account).toContain("receivable");
    expect(lines[0]?.amountMinor).toBe(11800000n);
  });
  it("bill posting balances with input tax debit", () => {
    expect(docTotal(bill, pack)).toBe(5900000n);
    const lines = docPostingLines(bill, pack, id);
    expect(proofTotals(lines).balanced).toBe(true);
    expect(lines.at(-1)?.account).toContain("payable");
  });
  it("payment lines and status flow", () => {
    const lines = paymentLines(invoice, 11800000n, "1010 Bank — Main", id);
    expect(proofTotals(lines).balanced).toBe(true);
    const posted = { ...invoice, status: "posted" as const };
    expect(docStatus(posted, pack)).toBe("posted");
    expect(docStatus({ ...posted, paidMinor: 5000000n }, pack)).toBe("part-paid");
    expect(docStatus({ ...posted, paidMinor: 11800000n }, pack)).toBe("paid");
    expect(docBalance({ ...posted, paidMinor: 1800000n }, pack)).toBe(10000000n);
    expect(() => paymentLines(invoice, 0n, "1010 Bank — Main", id)).toThrow();
  });
  it("quote converts to invoice with fresh numbering", () => {
    const quote: Document = { ...invoice, id: "q1", number: "QTE-0001", kind: "quote" };
    const converted = convertDocument(quote, [invoice, quote], "new", "2026-12-24", "2027-01-23");
    expect(converted.kind).toBe("invoice");
    expect(converted.number).toBe("INV-0002");
    expect(converted.lines).toEqual(invoice.lines);
    expect(nextDocNumber([quote], "quote")).toBe("QTE-0002");
    expect(nextDocNumber([], "po")).toBe("PO-0001");
  });
  it("foreign currency posting converts and still balances", () => {
    const usd: Document = { ...invoice, currency: "USD", rate: "278.50" };
    const lines = docPostingLines(usd, pack, id);
    expect(proofTotals(lines).balanced).toBe(true);
    expect(lines[0]?.amountMinor).toBe(11800000n * 27850n / 100n);
    expect(lines[0]?.description).toContain("USD @ 278.50");
  });
  it("numbering per kind", () => {
    expect(nextDocNumber([invoice], "invoice")).toBe("INV-0002");
    expect(nextDocNumber([invoice], "bill")).toBe("BILL-0001");
  });
});

import { allocatePayment } from "./documents";

describe("allocations", () => {
  it("allocates oldest due first, refuses overpayment", () => {
    const docs: Document[] = [
      { ...invoice, id: "a", number: "INV-0001", status: "posted", dueDate: "2027-02-01" },
      { ...invoice, id: "b", number: "INV-0002", status: "posted", dueDate: "2027-01-01" },
    ];
    const allocs = allocatePayment(docs, "Acme", "invoice", 15000000n, pack);
    expect(allocs).toEqual([
      { docId: "b", amountMinor: 11800000n },
      { docId: "a", amountMinor: 3200000n },
    ]);
    expect(() => allocatePayment(docs, "Acme", "invoice", 99999999n, pack))
      .toThrow(/exceeds open balance/);
  });
});

describe("sales orders", () => {
  it("numbered SO and convert to invoice", () => {
    const so = { id: "1", number: "SO-0001", kind: "so", contact: "Acme", date: "2026-12-24",
      dueDate: "2027-01-23", status: "draft", paidMinor: 0n, entrySeq: null,
      lines: [{ description: "Widgets", account: "4000 Sales", amountMinor: 10000n }] } as never;
    expect(nextDocNumber([so], "so")).toBe("SO-0002");
    const inv = convertDocument(so, [so], "2", "2026-12-24", "2027-01-23");
    expect(inv.kind).toBe("invoice");
    expect(inv.number).toBe("INV-0001");
  });
});

describe("document preview totals", () => {
  it("exact subtotal tax total and invalid flag", () => {
    const totals = previewTotals([
      { description: "Work", amount: "100000", taxCode: "GST18" },
      { description: "Bad", amount: "abc", taxCode: "" },
    ], packFor("PK"), "PKR");
    expect(totals).toEqual({ netMinor: 10000000n, taxMinor: 1800000n,
      totalMinor: 11800000n, invalid: true });
  });
});

import { postDocumentAtomic } from "./documents";
describe("atomic subledger posting", () => {
  it("posts GL and marks document together, refuses repost", async () => {
    let n = 0;
    const doc = { id: "d1", number: "INV-1", kind: "invoice", contact: "Acme",
      date: "2026-12-28", dueDate: "2027-01-18", status: "draft", paidMinor: 0n,
      entrySeq: null, lines: [{ description: "Work", account: "4000 Sales", amountMinor: 100000n }] } as never;
    const { entry, document } = await postDocumentAtomic([], doc, packFor("PK"), () => `id-${++n}`, "PKR");
    expect(entry.seq).toBe(1);
    expect(document.status).toBe("posted");
    expect(document.entrySeq).toBe(1);
    await expect(postDocumentAtomic([entry], document, packFor("PK"), () => "x", "PKR")).rejects.toThrow();
  });
});

describe("doc net and tax", () => {
  it("net and tax split", () => {
    expect(docNet(invoice)).toBe(10000000n);
    expect(docTax(invoice, pack)).toBe(1800000n);
    expect(AR_ACCOUNT).toContain("1100");
    expect(AP_ACCOUNT).toContain("2000");
  });
});
