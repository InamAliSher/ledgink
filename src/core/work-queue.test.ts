// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { workQueue } from "./work-queue";
import { packFor } from "./tax";
import type { Document } from "./documents";
import { postEntry } from "./ledger";

const doc = (number: string, kind: Document["kind"], status: Document["status"], dueDate: string): Document => ({
  id: number, number, kind, contact: "Acme", date: "2026-12-01", dueDate,
  lines: [{ description: "Work", account: "4000 Sales", amountMinor: 10000n }],
  status, paidMinor: 0n, entrySeq: null,
});

describe("work queue", () => {
  it("orders overdue, bills, drafts, bank and tax", async () => {
    const tax = await postEntry([], { id: "t", idempotencyKey: "t", date: "2026-12-01", currency: "PKR", lines: [
      { id: "t1", account: "1100 Accounts receivable", description: "Sale", amountMinor: 11800n },
      { id: "t2", account: "2100 Tax payable", description: "Tax", amountMinor: -1800n },
      { id: "t3", account: "4000 Sales", description: "Sale", amountMinor: -10000n },
    ] });
    const queue = workQueue([tax.entry], [
      doc("INV-2", "invoice", "posted", "2026-12-20"),
      doc("INV-1", "invoice", "posted", "2026-12-10"),
      doc("BILL-1", "bill", "posted", "2026-12-15"),
      doc("INV-3", "invoice", "draft", "2027-01-01"),
    ], [{ id: "b1", date: "2026-12-26", description: "Bank fee", amountMinor: -1500n, matchedEntrySeq: null }],
    packFor("PK"), "2026-12-27");
    expect(queue.map((q) => q.label)).toEqual([
      "Chase overdue invoice INV-1 · Acme",
      "Chase overdue invoice INV-2 · Acme",
      "Pay bill BILL-1 · Acme",
      "Review draft invoice INV-3 · Acme",
      "Review bank line · Bank fee",
      "Tax payable balance to review",
    ]);
    expect(queue.at(-1)!.amountMinor).toBe(1800n);
  });
});
