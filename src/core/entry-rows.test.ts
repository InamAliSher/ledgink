// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { entriesFromRows, planEntryRowWrites } from "./entry-rows";
describe("append-only entry rows", () => {
  it("inserts only new rows, skips identical, flags tampered", () => {
    const existing = new Map([[1, { seq: 1, hash: "a" }], [2, { seq: 2, hash: "b" }]]);
    const plan = planEntryRowWrites(existing, [
      { seq: 1, hash: "a" }, { seq: 2, hash: "CHANGED" }, { seq: 3, hash: "c" }, { seq: 3, hash: "c" },
    ]);
    expect(plan.insert.map((r) => r.seq)).toEqual([3]);
    expect(plan.conflicts).toEqual([2]);
    expect(plan.skipped).toBe(2);
  });
  it("migration from a bundle rebuilds contiguous entries and reports gaps", () => {
    const { entries, gaps } = entriesFromRows([{ seq: 2 }, { seq: 1 }, { seq: 4 }]);
    expect(entries.map((e) => e.seq)).toEqual([1, 2, 4]);
    expect(gaps).toEqual([3]);
  });
});
