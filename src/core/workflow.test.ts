// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  decideApproval, inboxQueue, localApiSchema, statementPortalHtml, webhookLogCsv,
} from "./workflow";

describe("workflow", () => {
  it("approval decides once", () => {
    const items = [{ id: "1", kind: "bill" as const, label: "Rent", amountMinor: 100n, state: "pending" as const, decidedBy: "", decidedAt: "" }];
    const approved = decideApproval(items, "1", "approved", "Inam", "2026-12-24");
    expect(approved[0]?.state).toBe("approved");
    expect(decideApproval(approved, "1", "rejected", "X", "2026-12-25")[0]?.state).toBe("approved");
  });

  it("inbox queue oldest first, done excluded", () => {
    const q = inboxQueue([
      { id: "2", name: "b", kind: "receipt", receivedAt: "2026-12-24", done: false },
      { id: "1", name: "a", kind: "bill", receivedAt: "2026-12-23", done: false },
      { id: "3", name: "c", kind: "other", receivedAt: "2026-12-22", done: true },
    ]);
    expect(q.map((i) => i.id)).toEqual(["1", "2"]);
  });

  it("webhook csv, schema and portal html", () => {
    expect(webhookLogCsv([{ id: "1", type: "invoice.posted", at: "2026-12-24", payload: { id: "9" } }]))
      .toContain("invoice.posted");
    expect(localApiSchema.properties.version.const).toBe(1);
    const html = statementPortalHtml("A & B", [{ date: "2026-12-24", label: "INV-1", amountMinor: 10000n }]);
    expect(html).toContain("A &amp; B");
    expect(html).toContain("INV-1");
    expect(html).toContain('lang="en-AU" dir="ltr"');
    expect(html).toContain("24 Dec 2026");
    expect(html).toContain("100.00 PKR");
  });
  it("statement html follows locale language, direction, date and money", () => {
    const urdu = statementPortalHtml("Acme", [{ date: "2026-12-24", label: "INV-1", amountMinor: 123456n }], "ur-PK", "PKR");
    expect(urdu).toContain('lang="ur-PK" dir="rtl"');
    expect(urdu).toContain("Acme کا اسٹیٹمنٹ");
    expect(urdu).toContain("1,234.56 PKR");
    expect(urdu).not.toContain("Statement for");
  });
});
