// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { isSafePaymentLink, paymentRequestText, storedPaymentLink } from "./payment-link";
import { packFor } from "./tax";
describe("payment link", () => {
  it("https only and text carries balance", () => {
    expect(isSafePaymentLink("https://pay.example.com/x")).toBe(true);
    expect(isSafePaymentLink("http://pay.example.com/x")).toBe(false);
    expect(isSafePaymentLink("https://user:secret@pay.example.com/x")).toBe(false);
    expect(isSafePaymentLink("https://user@pay.example.com/x")).toBe(false);
    expect(isSafePaymentLink("https://pay.example.com/x y")).toBe(false);
    expect(isSafePaymentLink(" https://pay.example.com/x")).toBe(false);
    const doc = { id: "1", number: "INV-1", kind: "invoice", contact: "Acme", date: "2026-12-01",
      dueDate: "2026-12-31", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] } as never;
    expect(storedPaymentLink("https://pay.example.com/x")).toBe("https://pay.example.com/x");
    expect(storedPaymentLink("https://user:secret@pay.example.com/x")).toBe("");
    expect(storedPaymentLink("x".repeat(3000))).toBe("");
    expect(storedPaymentLink(null)).toBe("");
    expect(paymentRequestText(doc, packFor("PK"), "PKR", "en-AU", "https://pay.example.com/x"))
      .toContain("100.00 PKR");
  });
});
