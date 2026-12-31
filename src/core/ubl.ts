// SPDX-License-Identifier: Apache-2.0
import { minorToDecimal } from "./money";
// UBL 2.1 Invoice export (Peppol BIS Billing 3.0 shape).
import { docTotal, type Document } from "./documents";
import type { CountryPack } from "./tax";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const amt = (minor: bigint, currency = "PKR") => minorToDecimal(minor, currency);
const category = (pack: CountryPack, taxCode?: string) => {
  const code = pack.codes.find((c) => c.code === taxCode);
  const id = !code ? "S" : code.kind === "zero" ? "Z" : code.kind === "exempt" ? "E"
    : code.kind === "out_of_scope" ? "O" : code.kind === "reverse_charge" ? "AE" : "S";
  const rate = code?.components.reduce((n, c) => n + c.rateBps, 0) ?? 0;
  return { id, percent: (rate / 100).toFixed(2) };
};
const endpoint = (id?: string) => {
  const match = id?.trim().match(/^(\d{4}):(\S+)$/);
  return match ? `<cbc:EndpointID schemeID="${match[1]}">${esc(match[2]!)}</cbc:EndpointID>` : "";
};
export interface UblParties { supplierId?: string | undefined; buyerId?: string | undefined; supplierTaxId?: string | undefined }
export function ublInvoice(
  doc: Document, pack: CountryPack, supplier: string, currency: string, parties: UblParties = {},
): string {
  const total = docTotal(doc, pack);
  const net = doc.lines.reduce((n, l) => n + l.amountMinor, 0n);
  const tax = total - net;
  const lines = doc.lines.map((l, i) => `  <cac:InvoiceLine>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">1</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${esc(currency)}">${amt(l.amountMinor, currency)}</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>${esc(l.description)}</cbc:Name>${l.taxCode ? `
      <cac:ClassifiedTaxCategory><cbc:ID>${category(pack, l.taxCode).id}</cbc:ID><cbc:Percent>${category(pack, l.taxCode).percent}</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory>` : ""}</cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${esc(currency)}">${amt(l.amountMinor, currency)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`).join("\n");
  const groups = new Map<string, bigint>();
  for (const l of doc.lines) groups.set(l.taxCode ?? "", (groups.get(l.taxCode ?? "") ?? 0n) + l.amountMinor);
  const subtotals = [...groups.entries()].map(([code, groupNet]) => {
    const cat = category(pack, code || undefined);
    const bps = BigInt(Math.round(Number(cat.percent) * 100));
    const groupTax = (groupNet * bps + 5000n) / 10000n;
    return `    <cac:TaxSubtotal>\n      <cbc:TaxableAmount currencyID="${esc(currency)}">${amt(groupNet, currency)}</cbc:TaxableAmount>\n      <cbc:TaxAmount currencyID="${esc(currency)}">${amt(groupTax, currency)}</cbc:TaxAmount>\n      <cac:TaxCategory><cbc:ID>${cat.id}</cbc:ID><cbc:Percent>${cat.percent}</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>\n    </cac:TaxSubtotal>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>${esc(doc.number)}</cbc:ID>
  <cbc:IssueDate>${esc(doc.date)}</cbc:IssueDate>
  <cbc:DueDate>${esc(doc.dueDate)}</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${esc(currency)}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party>${endpoint(parties.supplierId)}<cac:PartyName><cbc:Name>${esc(supplier)}</cbc:Name></cac:PartyName>${parties.supplierTaxId ? `<cac:PartyTaxScheme><cbc:CompanyID>${esc(parties.supplierTaxId)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}</cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party>${endpoint(parties.buyerId)}<cac:PartyName><cbc:Name>${esc(doc.contact)}</cbc:Name></cac:PartyName></cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${esc(currency)}">${amt(tax, currency)}</cbc:TaxAmount>
${subtotals}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${esc(currency)}">${amt(net, currency)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${esc(currency)}">${amt(net, currency)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${esc(currency)}">${amt(total, currency)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${esc(currency)}">${amt(total - doc.paidMinor, currency)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines}
</Invoice>
`;
}
