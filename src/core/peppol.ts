// SPDX-License-Identifier: Apache-2.0
import { calendarIso } from "./dates";
import type { Document } from "./documents";
export interface PeppolCheck { label: string; ok: boolean; hint: string }
const realDate = (iso: unknown): iso is string => {
  const m = typeof iso === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  return m !== null && calendarIso(Number(m[1]), Number(m[2]), Number(m[3])) !== null;
};
export function peppolReadiness(doc: Document, supplierName: string, supplierId: string, buyerId: string): PeppolCheck[] {
  const text = (v: unknown) => typeof v === "string" ? v.trim() : "";
  const idOk = (v: string) => /^\d{4}:\S+$/.test(text(v));
  const lines = Array.isArray(doc?.lines) ? doc.lines : [];
  return [
    { label: "Invoice number", ok: Boolean(text(doc?.number)), hint: "Required BT-1" },
    // Real calendar dates, due not before issue: a stored
    // 2027-02-31 or a due date before the issue date is not ready.
    { label: "Issue and due dates", ok: realDate(doc?.date) && realDate(doc?.dueDate) && doc.dueDate >= doc.date, hint: "BT-2 and BT-9" },
    { label: "Supplier name", ok: Boolean(text(supplierName)), hint: "BT-27" },
    { label: "Supplier Peppol ID scheme:value", ok: idOk(supplierId), hint: "Example 0151:12345678901 ABN" },
    { label: "Buyer Peppol ID scheme:value", ok: idOk(buyerId), hint: "Ask buyer for their Peppol ID" },
    { label: "Lines with descriptions", ok: lines.length > 0 && lines.every((l) => text(l?.description)), hint: "BT-153 item name" },
    // every() on zero lines is vacuously true; an invoice with no
    // lines has no VAT category and must not pass this check.
    { label: "Tax code on lines", ok: lines.length > 0 && lines.every((l) => text(l?.taxCode)), hint: "VAT category needed per line" },
    { label: "Access point account", ok: false, hint: "Sending needs a Peppol access point; Ledgink does not send" },
  ];
}
/** Percent of checks passing; no checks is 0, never NaN. */
export const peppolScore = (checks: PeppolCheck[]) =>
  checks.length === 0 ? 0
    : Math.round(checks.filter((c) => c.ok).length / checks.length * 100);
