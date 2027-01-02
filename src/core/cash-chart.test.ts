// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { cashMovement } from "./cash-chart";
import { postEntry } from "./ledger";

describe("cash movement chart", () => {
  it("uses signed bank lines and normalises heights", async () => {
    const a = await postEntry([], { id: "a", idempotencyKey: "a", date: "2026-12-01", currency: "PKR", lines: [
      { id: "a1", account: "1010 Bank — Main", description: "In", amountMinor: 100000n },
      { id: "a2", account: "4000 Sales", description: "In", amountMinor: -100000n },
    ] });
    const b = await postEntry([a.entry], { id: "b", idempotencyKey: "b", date: "2026-12-02", currency: "PKR", lines: [
      { id: "b1", account: "5000 Rent", description: "Out", amountMinor: 25000n },
      { id: "b2", account: "1010 Bank — Main", description: "Out", amountMinor: -25000n },
    ] });
    expect(cashMovement([a.entry, b.entry])).toEqual([
      { seq: 1, date: "2026-12-01", amountMinor: 100000n, heightPercent: 100 },
      { seq: 2, date: "2026-12-02", amountMinor: -25000n, heightPercent: 25 },
    ]);
  });
  it("caps at the latest bank movements and ignores a corrupt limit", () => {
    const entries = Array.from({ length: 40 }, (_, i) => ({
      seq: i + 1, date: "2026-12-01",
      lines: [{ account: i % 2 === 0 ? "1010 Bank — Main" : "5000 Rent", amountMinor: 100n }],
    })) as unknown as Parameters<typeof cashMovement>[0];
    expect(cashMovement(entries)).toHaveLength(14);
    expect(cashMovement(entries).at(-1)?.seq).toBe(39);
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 2.5, 10_000]) {
      expect(cashMovement(entries, "1010 Bank — Main", bad).length).toBeLessThanOrEqual(14);
    }
    expect(cashMovement(entries, "1010 Bank — Main", 3).map((m) => m.seq)).toEqual([35, 37, 39]);
  });
});
