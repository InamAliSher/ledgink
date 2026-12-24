// SPDX-License-Identifier: Apache-2.0
import type { Document } from "./documents";
export interface PeppolCheck { label: string; ok: boolean; hint: string }
export function peppolReadiness(doc: Document, supplierName: string, supplierId: string, buyerId: string): PeppolCheck[] {
  const idOk = (v: string) => /^\d{4}:\S+$/.test(v.trim());
  return [
    { label: "Invoice number", ok: Boolean(doc.number), hint: "Required BT-1" },
    { label: "Issue and due dates", ok: Boolean(doc.date && doc.dueDate), hint: "BT-2 and BT-9" },
    { label: "Supplier name", ok: Boolean(supplierName.trim()), hint: "BT-27" },
    { label: "Supplier Peppol ID scheme:value", ok: idOk(supplierId), hint: "Example 0151:12345678901 ABN" },
    { label: "Buyer Peppol ID scheme:value", ok: idOk(buyerId), hint: "Ask buyer for their Peppol ID" },
    { label: "Lines with descriptions", ok: doc.lines.length > 0 && doc.lines.every((l) => l.description.trim()), hint: "BT-153 item name" },
    { label: "Tax code on lines", ok: doc.lines.every((l) => l.taxCode), hint: "VAT category needed per line" },
    { label: "Access point account", ok: false, hint: "Sending needs a Peppol access point; Ledgink does not send" },
  ];
}
export const peppolScore = (checks: PeppolCheck[]) =>
  Math.round(checks.filter((c) => c.ok).length / checks.length * 100);
