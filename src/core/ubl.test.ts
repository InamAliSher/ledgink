// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { ublInvoice } from "./ubl";
import { packFor } from "./tax";
describe("ubl", () => {
  it("invoice xml carries totals and escapes", () => {
    const doc = { id: "1", number: "INV-1", kind: "invoice", contact: "A & B", date: "2026-12-24",
      dueDate: "2027-01-23", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "Work", account: "4000 Sales", amountMinor: 100000n, taxCode: "GST" }] } as never;
    const xml = ublInvoice(doc, packFor("AU"), "My Books", "AUD");
    expect(xml).toContain("<cbc:ID>INV-1</cbc:ID>");
    expect(xml).toContain("A &amp; B");
    expect(xml).toContain(">1100.00</cbc:PayableAmount>");
  });
});
