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

describe("ubl parties and exact amounts", () => {
  it("endpoint IDs, tax subtotal and bigint amount", () => {
    const doc = { id: "1", number: "INV-9", kind: "invoice", contact: "Buyer & Co",
      date: "2026-12-27", dueDate: "2027-01-27", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ description: "Work", account: "4000 Sales", amountMinor: 900719925474099300n, taxCode: "GST" }] } as never;
    const xml = ublInvoice(doc, packFor("AU"), "Seller", "AUD",
      { supplierId: "0151:12345678901", buyerId: "0151:98765432109", supplierTaxId: "12345678901" });
    expect(xml).toContain('<cbc:EndpointID schemeID="0151">12345678901</cbc:EndpointID>');
    expect(xml).toContain("<cac:TaxSubtotal>");
    expect(xml).toContain("9007199254740993.00");
    expect(xml).toContain("Buyer &amp; Co");
  });
});

describe("ubl tax categories", () => {
  it("zero and standard carry category and percent", () => {
    const base = { id: "1", number: "INV-2", kind: "invoice", contact: "B", date: "2026-12-24",
      dueDate: "2027-01-23", status: "posted", paidMinor: 0n, entrySeq: 1 } as never;
    const zero = ublInvoice({ ...(base as object), lines: [{ description: "Export", account: "4000 Sales", amountMinor: 1000n, taxCode: "FRE" }] } as never, packFor("AU"), "S", "AUD");
    expect(zero).toContain("<cbc:ID>Z</cbc:ID>");
    const std = ublInvoice({ ...(base as object), lines: [{ description: "Work", account: "4000 Sales", amountMinor: 1000n, taxCode: "GST" }] } as never, packFor("AU"), "S", "AUD");
    expect(std).toContain("<cbc:Percent>10.00</cbc:Percent>");
  });
});

describe("en16931 required elements", () => {
  it("carries customization, profile, parties, tax and monetary totals", () => {
    const doc = { id: "1", number: "INV-3", kind: "invoice", contact: "B", date: "2026-12-24",
      dueDate: "2027-01-23", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ description: "Work", account: "4000 Sales", amountMinor: 1000n, taxCode: "GST" }] } as never;
    const xml = ublInvoice(doc, packFor("AU"), "S", "AUD");
    for (const tag of ["CustomizationID", "ProfileID", "AccountingSupplierParty",
      "AccountingCustomerParty", "TaxTotal", "LegalMonetaryTotal", "InvoiceLine"]) {
      expect(xml).toContain(tag);
    }
  });
});
