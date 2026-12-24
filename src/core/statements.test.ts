// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { statement } from "./statements";
import { packFor } from "./tax";
describe("statements", () => {
  it("customer totals and balance", () => {
    const doc = (number: string, paid: bigint) => ({ id: number, number, kind: "invoice", contact: "Acme",
      date: "2026-12-01", dueDate: "2026-12-31", status: "posted", paidMinor: paid, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] }) as never;
    const s = statement([doc("INV-1", 10000n), doc("INV-2", 4000n)], packFor("PK"), "Acme", "invoice");
    expect(s.totalMinor).toBe(20000n);
    expect(s.balanceMinor).toBe(6000n);
    const bill = { ...(doc("BILL-1", 0n) as object), kind: "bill" } as never;
    expect(statement([bill], packFor("PK"), "Acme", "bill").balanceMinor).toBe(10000n);
  });
});
