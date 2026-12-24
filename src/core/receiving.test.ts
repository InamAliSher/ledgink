// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { receivingLines } from "./receiving";
import { packFor } from "./tax";
describe("receiving", () => {
  it("PO receipt balances, invoice refused", () => {
    const po = { id: "1", number: "PO-1", kind: "po", contact: "City", date: "2026-12-01",
      dueDate: "2026-12-31", status: "draft", paidMinor: 0n, entrySeq: null,
      lines: [{ id: "l", description: "Stock", amountMinor: 50000n }] } as never;
    expect(receivingLines(po, packFor("PK"), () => "x").reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
    expect(() => receivingLines({ ...(po as object), kind: "invoice" } as never, packFor("PK"), () => "x")).toThrow();
  });
});
