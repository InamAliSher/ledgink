// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { documentMailto } from "./email-draft";
import { packFor } from "./tax";
describe("email draft", () => {
  it("builds an encoded mailto with totals", () => {
    const doc = { id: "1", number: "INV-1", kind: "invoice", contact: "Acme", date: "2026-12-01",
      dueDate: "2026-12-31", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "Work", amountMinor: 10000n }] } as never;
    const href = documentMailto(doc, packFor("PK"), "PKR", "en-AU");
    expect(href.startsWith("mailto:?subject=Invoice%20INV-1")).toBe(true);
    expect(decodeURIComponent(href)).toContain("Balance due: 100.00 PKR");
  });
});
