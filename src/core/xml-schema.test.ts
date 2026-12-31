// SPDX-License-Identifier: Apache-2.0
// Exponent formatting for UBL/SAF-T, plus sample generation for the
// weekly schema-validation workflow (XML_SAMPLE_DIR set in CI).
import { describe, expect, it } from "vitest";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { writeFileSync, mkdirSync } from "node:fs";
import { ublInvoice } from "./ubl";
import { saftXml } from "./saft";
import { packFor } from "./tax";
const doc = (currency: string, amountMinor: bigint) => ({
  id: "1", number: "INV-1", kind: "invoice", contact: "Buyer", date: "2026-12-31",
  dueDate: "2027-01-30", status: "posted", paidMinor: 0n, entrySeq: 1, currency,
  lines: [{ id: "l", description: "Work", account: "4000 Sales", amountMinor, taxCode: "GST" }],
}) as never;
describe("xml exponent formatting", () => {
  it("JPY zero-decimal amounts carry no fraction", () => {
    const xml = ublInvoice(doc("JPY", 10000n), packFor("AU"), "Seller", "JPY");
    expect(xml).toContain('currencyID="JPY">11000</cbc:PayableAmount>');
    expect(xml).not.toContain("11000.00");
  });
  it("KWD three-decimal amounts keep three places", () => {
    const xml = ublInvoice(doc("KWD", 100000n), packFor("AU"), "Seller", "KWD");
    expect(xml).toContain('currencyID="KWD">110.000</cbc:PayableAmount>');
  });
  it("writes schema samples when asked", () => {
    const dir = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.XML_SAMPLE_DIR;
    const ubl = ublInvoice(doc("AUD", 100000n), packFor("AU"), "Seller Pty Ltd", "AUD",
      { supplierId: "0151:12345678901", buyerId: "0151:98765432109", supplierTaxId: "12345678901" });
    const saft = saftXml(
      [{ code: "1010", name: "Bank" }, { code: "4000", name: "Sales" }] as never,
      [{ seq: 1, date: "2026-12-31", lines: [
        { account: "1010 Bank", description: "Sale", amountMinor: 110000n },
        { account: "4000 Sales", description: "Sale", amountMinor: -110000n },
      ] }] as never, "Seller Pty Ltd", "AUD");
    expect(ubl).toContain("<Invoice");
    expect(saft).toContain("<AuditFile");
    if (dir) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${dir}/ubl-invoice.xml`, ubl);
      writeFileSync(`${dir}/saft.xml`, saft);
    }
  });
});
