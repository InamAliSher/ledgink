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

describe("receiving border", () => {
  const po = (lines: unknown[]) => ({ id: "1", number: "PO-1", kind: "po", contact: "City",
    date: "2026-12-01", dueDate: "2026-12-31", status: "draft", paidMinor: 0n,
    entrySeq: null, lines }) as never;
  it("mixed inclusive and exclusive lines receive at per-line ex-tax net", () => {
    // AU: 110.00 GST-INC contains 10.00 tax; 100.00 GST exclusive.
    const lines = receivingLines(po([
      { id: "a", description: "A", account: "1200 Inventory", amountMinor: 11000n, taxCode: "GST-INC" },
      { id: "b", description: "B", account: "1200 Inventory", amountMinor: 10000n, taxCode: "GST" },
    ]), packFor("AU"), () => "x");
    expect(lines[0]!.amountMinor).toBe(20000n);
    expect(lines[1]!.amountMinor).toBe(-20000n);
  });
  it("GRNI resolves by chart code when renamed", () => {
    const chart = [{ code: "2010", name: "GRNI clearing", role: "liability" },
      { code: "1200", name: "Stock on hand", role: "inventory" }];
    const lines = receivingLines(po([{ id: "a", description: "A", account: "1200 Inventory", amountMinor: 5000n }]),
      packFor("AU"), () => "x", chart);
    expect(lines[1]!.account).toBe("2010 GRNI clearing");
  });
  it("refuses zero and negative lines", () => {
    expect(() => receivingLines(po([]), packFor("AU"), () => "x")).toThrow(/positive/);
    expect(() => receivingLines(po([{ id: "a", description: "A", account: "x", amountMinor: 0n }]), packFor("AU"), () => "x")).toThrow(/positive/);
    expect(() => receivingLines(po([{ id: "a", description: "A", account: "x", amountMinor: -100n }]), packFor("AU"), () => "x")).toThrow(/positive/);
  });
});
