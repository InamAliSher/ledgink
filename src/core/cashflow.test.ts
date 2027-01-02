// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { cashflowForecast } from "./cashflow";
import { packFor } from "./tax";
describe("cashflow forecast", () => {
  it("buckets open invoices and bills by due week", () => {
    const doc = (kind: string, dueDate: string) => ({ id: dueDate + kind, number: "X", kind,
      contact: "A", date: "2026-12-01", dueDate, status: kind === "invoice" ? "draft" : "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] }) as never;
    const rows = cashflowForecast(
      [doc("invoice", "2026-12-26"), doc("bill", "2027-01-10")], packFor("PK"), "2026-12-24");
    expect(rows[0]!.inMinor).toBe(10000n);
    expect(rows[2]!.outMinor).toBe(10000n);
    expect(rows[0]!.netMinor).toBe(10000n);
  });
});

describe("cashflow seeded demo dates", () => {
  it("includes draft bill and invoice due in January", () => {
    const doc = (kind: string, dueDate: string, amountMinor: bigint) => ({ id: dueDate + kind, number: "X", kind,
      contact: "A", date: "2026-12-25", dueDate, status: "draft", paidMinor: 0n, entrySeq: null,
      lines: [{ id: "l", description: "x", amountMinor }] }) as never;
    const rows = cashflowForecast(
      [doc("bill", "2027-01-02", 2500000n), doc("invoice", "2027-01-09", 15000000n)],
      packFor("PK"), "2026-12-28");
    expect(rows[0]!.outMinor).toBe(2500000n);
    expect(rows[1]!.inMinor).toBe(15000000n);
  });
});

describe("cashflow invalid stored dates", () => {
  it("impossible due dates are skipped, never rolled into a week", () => {
    const doc = { id: "x", number: "X", kind: "invoice", contact: "A", date: "2026-12-01",
      dueDate: "2027-02-31", status: "posted", paidMinor: 0n, entrySeq: 1,
      lines: [{ id: "l", description: "x", amountMinor: 10000n }] } as never;
    const rows = cashflowForecast([doc], packFor("PK"), "2027-02-24");
    expect(rows.every((r) => r.inMinor === 0n)).toBe(true);
  });
});
