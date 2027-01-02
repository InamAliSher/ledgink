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

import { COUNTRY_PACKS } from "./tax";
import { docPostingLines, docTotal, type Document } from "./documents";

// Parse a 2-decimal UBL amount back to minor units exactly.
const minor = (s: string): bigint => {
  const neg = s.startsWith("-");
  const [whole, frac = ""] = (neg ? s.slice(1) : s).split(".");
  const v = BigInt(whole!) * 100n + BigInt((frac + "00").slice(0, 2));
  return neg ? -v : v;
};
const field = (xml: string, tag: string): bigint =>
  minor(xml.match(new RegExp(`<cbc:${tag} currencyID="[^"]+">(-?[0-9.]+)</cbc:${tag}>`))![1]!);
const mkDoc = (lines: Document["lines"], paidMinor = 0n): Document => ({
  id: "1", number: "INV-1", kind: "invoice", contact: "Buyer", date: "2026-12-24",
  dueDate: "2027-01-23", status: "posted", paidMinor, entrySeq: 1, lines,
});
function expectConsistent(xml: string, doc: Document, pack: ReturnType<typeof packFor>) {
  const taxBlock = xml.split("<cac:WithholdingTaxTotal>")[0]!;
  const subtotalTaxable = [...taxBlock.matchAll(/<cac:TaxSubtotal>\s*<cbc:TaxableAmount[^>]*>(-?[0-9.]+)<\/cbc:TaxableAmount>\s*<cbc:TaxAmount[^>]*>(-?[0-9.]+)<\/cbc:TaxAmount>/g)];
  const lineNets = [...xml.matchAll(/<cac:InvoiceLine>[\s\S]*?<cbc:LineExtensionAmount[^>]*>(-?[0-9.]+)<\/cbc:LineExtensionAmount>/g)]
    .map((m) => minor(m[1]!));
  const withholding = xml.includes("<cac:WithholdingTaxTotal>")
    ? minor(xml.split("<cac:WithholdingTaxTotal>")[1]!.match(/<cbc:TaxAmount[^>]*>(-?[0-9.]+)<\/cbc:TaxAmount>/)![1]!)
    : 0n;
  const prepaid = xml.includes("<cbc:PrepaidAmount") ? field(xml, "PrepaidAmount") : 0n;
  expect(lineNets.reduce((n, v) => n + v, 0n)).toBe(field(xml, "TaxExclusiveAmount"));
  expect(subtotalTaxable.reduce((n, m) => n + minor(m[1]!), 0n)).toBe(field(xml, "TaxExclusiveAmount"));
  expect(subtotalTaxable.reduce((n, m) => n + minor(m[2]!), 0n))
    .toBe(minor(taxBlock.match(/<cac:TaxTotal>\s*<cbc:TaxAmount[^>]*>(-?[0-9.]+)<\/cbc:TaxAmount>/)![1]!));
  expect(field(xml, "TaxExclusiveAmount") + minor(taxBlock.match(/<cac:TaxTotal>\s*<cbc:TaxAmount[^>]*>(-?[0-9.]+)<\/cbc:TaxAmount>/)![1]!))
    .toBe(field(xml, "TaxInclusiveAmount"));
  expect(field(xml, "TaxInclusiveAmount") - withholding - prepaid).toBe(field(xml, "PayableAmount"));
  expect(field(xml, "TaxInclusiveAmount") - withholding).toBe(docTotal(doc, pack));
  // Category rules: S carries a positive rate; Z/E/O/AE carry 0% and
  // no tax; E/O/AE state a reason in the breakdown.
  for (const m of taxBlock.matchAll(/<cac:TaxCategory><cbc:ID>([A-Z]+)<\/cbc:ID><cbc:Percent>([0-9.]+)<\/cbc:Percent>([\s\S]*?)<cac:TaxScheme>/g)) {
    if (m[1] === "S") expect(Number(m[2])).toBeGreaterThan(0);
    else expect(m[2]).toBe("0.00");
    if (["E", "O", "AE"].includes(m[1]!)) expect(m[3]).toContain("TaxExemptionReason");
  }
}

describe("ubl consistency across tax kinds", () => {
  it("every shipped country-pack code reconciles, positive and negative", () => {
    for (const pack of COUNTRY_PACKS) {
      for (const code of pack.codes) {
        for (const amountMinor of [10000n, -10000n]) {
          const doc = mkDoc([{ description: "Work", account: "4000 Sales", amountMinor, taxCode: code.code }]);
          expectConsistent(ublInvoice(doc, pack, "Seller", "AUD"), doc, pack);
        }
      }
    }
  });
  it("inclusive lines export net, mixed with exclusive, zero, uncoded and negative", () => {
    const doc = mkDoc([
      { description: "Exclusive", account: "4000 Sales", amountMinor: 10000n, taxCode: "GST" },
      { description: "Inclusive", account: "4000 Sales", amountMinor: 11000n, taxCode: "GST-INC" },
      { description: "Free", account: "4000 Sales", amountMinor: 5000n, taxCode: "FRE" },
      { description: "Uncoded", account: "4000 Sales", amountMinor: 1000n },
      { description: "Credit", account: "4000 Sales", amountMinor: -2000n, taxCode: "GST" },
    ]);
    const xml = ublInvoice(doc, packFor("AU"), "Seller", "AUD");
    expect(field(xml, "TaxExclusiveAmount")).toBe(24000n);
    expect(field(xml, "PayableAmount")).toBe(25800n);
    expectConsistent(xml, doc, packFor("AU"));
  });
  it("reverse charge is AE at 0% with reason, no VAT charged", () => {
    const doc = mkDoc([{ description: "Work", account: "4000 Sales", amountMinor: 10000n, taxCode: "RC" }]);
    const xml = ublInvoice(doc, packFor("GB"), "Seller", "GBP");
    expect(xml).toContain("<cbc:ID>AE</cbc:ID><cbc:Percent>0.00</cbc:Percent>");
    expect(xml).toContain("VATEX-EU-AE");
    expect(field(xml, "PayableAmount")).toBe(10000n);
    expectConsistent(xml, doc, packFor("GB"));
  });
  it("withholding sits outside VAT and part payment is prepaid", () => {
    const doc = mkDoc([{ description: "Work", account: "4000 Sales", amountMinor: 10000n, taxCode: "WHT" }], 2000n);
    const xml = ublInvoice(doc, packFor("PK"), "Seller", "PKR");
    expect(xml).toContain("<cac:WithholdingTaxTotal>");
    expect(field(xml, "TaxInclusiveAmount")).toBe(10000n);
    expect(field(xml, "PrepaidAmount")).toBe(2000n);
    expect(field(xml, "PayableAmount")).toBe(7550n);
    expectConsistent(xml, doc, packFor("PK"));
  });
  it("part-paid standard invoice carries PrepaidAmount", () => {
    const doc = mkDoc([{ description: "Work", account: "4000 Sales", amountMinor: 10000n, taxCode: "GST" }], 3000n);
    const xml = ublInvoice(doc, packFor("AU"), "Seller", "AUD");
    expect(field(xml, "PrepaidAmount")).toBe(3000n);
    expect(field(xml, "PayableAmount")).toBe(8000n);
    expectConsistent(xml, doc, packFor("AU"));
  });
  it("negative inclusive line posts balanced and exports signed net and tax", () => {
    const doc = mkDoc([{ description: "Credit", account: "4000 Sales", amountMinor: -11000n, taxCode: "GST-INC" }]);
    let n = 0;
    const lines = docPostingLines(doc, packFor("AU"), () => `x${++n}`);
    expect(lines.reduce((s, l) => s + l.amountMinor, 0n)).toBe(0n);
    const xml = ublInvoice(doc, packFor("AU"), "Seller", "AUD");
    expect(field(xml, "TaxExclusiveAmount")).toBe(-10000n);
    expect(field(xml, "PayableAmount")).toBe(-11000n);
    expectConsistent(xml, doc, packFor("AU"));
  });
});
