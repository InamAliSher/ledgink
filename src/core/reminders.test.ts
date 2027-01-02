// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { overdueInvoices, reminderMailto } from "./reminders";
import { packFor } from "./tax";
describe("reminders", () => {
  it("lists overdue invoices oldest first with mailto", () => {
    const doc = (dueDate: string) => ({ id: dueDate, number: "INV-1", kind: "invoice", contact: "Acme",
      date: "2026-11-01", dueDate, status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] }) as never;
    const rows = overdueInvoices([doc("2026-12-20"), doc("2026-12-01"), doc("2027-01-01")],
      packFor("PK"), "2026-12-24");
    expect(rows.map((r) => r.daysOverdue)).toEqual([23, 4]);
    expect(decodeURIComponent(reminderMailto(rows[0]!, "PKR", "en-AU"))).toContain("23 days overdue");
    // Arabic mail uses the many plural form; digits stay Western
    // per the app-wide ar/ur latn digit policy.
    const ar = decodeURIComponent(reminderMailto(rows[0]!, "PKR", "ar-AE"));
    expect(ar).toContain("23 يومًا");
    expect(ar).not.toContain("23 days");
  });
});

describe("reminders invalid stored dates", () => {
  it("impossible due dates never become overdue", () => {
    const doc = { id: "x", number: "INV-1", kind: "invoice", contact: "Acme",
      date: "2026-11-01", dueDate: "2026-02-31", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] } as never;
    expect(overdueInvoices([doc], packFor("PK"), "2026-12-24")).toEqual([]);
  });
});
