// SPDX-License-Identifier: Apache-2.0
import { minorToDecimal } from "./money";
// UBL 2.1 Invoice export (Peppol BIS Billing 3.0 shape). Amounts come
// from docTaxBreakdown, the same per-code split behind docTotal, so
// line, tax-subtotal and monetary totals always reconcile:
//   sum(line net) = TaxExclusive, sum(subtotal tax) = TaxTotal,
//   TaxExclusive + TaxTotal = TaxInclusive,
//   TaxInclusive - withholding - prepaid = Payable.
// Inclusive lines export their net (tax-exclusive) amount; reverse
// charge exports category AE at 0% with the VATEX-EU-AE reason (the
// buyer self-accounts, so no VAT is charged here); withholding is not
// VAT, so it sits in WithholdingTaxTotal and only reduces Payable.
import { docLineNetMinor, docTaxBreakdown, type Document } from "./documents";
import type { CountryPack } from "./tax";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const amt = (minor: bigint, currency = "PKR") => minorToDecimal(minor, currency);

interface Category { id: string; percent: string; reasonCode?: string; reason?: string }
const categoryFor = (kind: string, rateBps: number): Category => {
  if (kind === "standard" && rateBps > 0) return { id: "S", percent: (rateBps / 100).toFixed(2) };
  if (kind === "zero") return { id: "Z", percent: "0.00" };
  if (kind === "exempt") return { id: "E", percent: "0.00", reason: "Exempt from VAT" };
  if (kind === "reverse_charge") return { id: "AE", percent: "0.00",
    reasonCode: "VATEX-EU-AE", reason: "Reverse charge" };
  // out_of_scope, withholding (not VAT), no code, and standard codes
  // whose rate is still zero all charge no VAT on this invoice.
  return { id: "O", percent: "0.00", reasonCode: "VATEX-EU-O", reason: "Not subject to VAT" };
};
const categoryXml = (cat: Category, withReason = true) =>
  `<cbc:ID>${cat.id}</cbc:ID><cbc:Percent>${cat.percent}</cbc:Percent>`
  + (withReason && cat.reasonCode ? `<cbc:TaxExemptionReasonCode>${cat.reasonCode}</cbc:TaxExemptionReasonCode>` : "")
  + (withReason && cat.reason ? `<cbc:TaxExemptionReason>${esc(cat.reason)}</cbc:TaxExemptionReason>` : "")
  + `<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>`;
const endpoint = (id?: string) => {
  const match = id?.trim().match(/^(\d{4}):(\S+)$/);
  return match ? `<cbc:EndpointID schemeID="${match[1]}">${esc(match[2]!)}</cbc:EndpointID>` : "";
};
export interface UblParties { supplierId?: string | undefined; buyerId?: string | undefined; supplierTaxId?: string | undefined }
export function ublInvoice(
  doc: Document, pack: CountryPack, supplier: string, currency: string, parties: UblParties = {},
): string {
  const breakdown = docTaxBreakdown(doc, pack);
  const byCode = new Map(breakdown.map((b) => [b.taxCode ?? "", b]));
  const taxExclusive = breakdown.reduce((n, b) => n + b.taxableMinor, 0n);
  const taxTotal = breakdown.reduce((n, b) => n + b.taxMinor, 0n);
  const withholding = breakdown.reduce((n, b) => n + b.withholdingMinor, 0n);
  const taxInclusive = taxExclusive + taxTotal;
  const prepaid = doc.paidMinor;
  const payable = taxInclusive - withholding - prepaid;
  const lines = doc.lines.map((l, i) => {
    const net = docLineNetMinor(doc, pack, i);
    const b = byCode.get(l.taxCode ?? "")!;
    return `  <cac:InvoiceLine>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">1</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${esc(currency)}">${amt(net, currency)}</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>${esc(l.description)}</cbc:Name>
      <cac:ClassifiedTaxCategory>${categoryXml(categoryFor(b.kind, b.rateBps), false)}</cac:ClassifiedTaxCategory></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${esc(currency)}">${amt(net, currency)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`;
  }).join("\n");
  // One VAT breakdown per category + rate + reason (EN 16931 BG-23):
  // exclusive and inclusive codes at the same rate merge, as do the
  // no-VAT kinds that share category O.
  const groups = new Map<string, { cat: Category; taxable: bigint; tax: bigint }>();
  for (const b of breakdown) {
    const cat = categoryFor(b.kind, b.rateBps);
    const key = `${cat.id}|${cat.percent}|${cat.reasonCode ?? ""}|${cat.reason ?? ""}`;
    const g = groups.get(key) ?? { cat, taxable: 0n, tax: 0n };
    g.taxable += b.taxableMinor; g.tax += b.taxMinor;
    groups.set(key, g);
  }
  const subtotals = [...groups.values()].map((g) =>
    `    <cac:TaxSubtotal>\n      <cbc:TaxableAmount currencyID="${esc(currency)}">${amt(g.taxable, currency)}</cbc:TaxableAmount>\n      <cbc:TaxAmount currencyID="${esc(currency)}">${amt(g.tax, currency)}</cbc:TaxAmount>\n      <cac:TaxCategory>${categoryXml(g.cat)}</cac:TaxCategory>\n    </cac:TaxSubtotal>`).join("\n");
  const withholdingXml = withholding === 0n ? "" : `
  <cac:WithholdingTaxTotal>
    <cbc:TaxAmount currencyID="${esc(currency)}">${amt(withholding, currency)}</cbc:TaxAmount>
${breakdown.filter((b) => b.withholdingMinor !== 0n).map((b) =>
    `    <cac:TaxSubtotal>\n      <cbc:TaxableAmount currencyID="${esc(currency)}">${amt(b.taxableMinor, currency)}</cbc:TaxableAmount>\n      <cbc:TaxAmount currencyID="${esc(currency)}">${amt(b.withholdingMinor, currency)}</cbc:TaxAmount>\n      <cbc:Percent>${(b.rateBps / 100).toFixed(2)}</cbc:Percent>\n      <cac:TaxCategory><cbc:ID>${esc(b.taxCode ?? "")}</cbc:ID><cbc:Percent>${(b.rateBps / 100).toFixed(2)}</cbc:Percent><cac:TaxScheme><cbc:ID>${esc(b.taxCode ?? "")}</cbc:ID></cac:TaxScheme></cac:TaxCategory>\n    </cac:TaxSubtotal>`).join("\n")}
  </cac:WithholdingTaxTotal>`;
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
    <cbc:TaxAmount currencyID="${esc(currency)}">${amt(taxTotal, currency)}</cbc:TaxAmount>
${subtotals}
  </cac:TaxTotal>${withholdingXml}
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${esc(currency)}">${amt(taxExclusive, currency)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${esc(currency)}">${amt(taxExclusive, currency)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${esc(currency)}">${amt(taxInclusive, currency)}</cbc:TaxInclusiveAmount>${prepaid === 0n ? "" : `
    <cbc:PrepaidAmount currencyID="${esc(currency)}">${amt(prepaid, currency)}</cbc:PrepaidAmount>`}
    <cbc:PayableAmount currencyID="${esc(currency)}">${amt(payable, currency)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines}
</Invoice>
`;
}
