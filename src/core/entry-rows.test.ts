// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { entriesFromRows, isValidEntryRow, planEntryRowWrites, validEntryRows } from "./entry-rows";
import idb from "./idb.ts?raw";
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
  it("corrupt and duplicate rows are isolated, first valid row wins", () => {
    const rows = validEntryRows([
      { seq: 1, hash: "first" }, { seq: 1, hash: "dupe" }, null, "junk",
      { seq: 1.5 }, { seq: -2 }, { seq: 0 }, { seq: Number.NaN },
      { seq: Number.POSITIVE_INFINITY }, [2], { seq: 2, hash: "ok" },
    ]);
    expect(rows).toEqual([{ seq: 1, hash: "first" }, { seq: 2, hash: "ok" }]);
    expect(isValidEntryRow({ seq: 3 })).toBe(true);
    expect(validEntryRows("nope")).toEqual([]);
    expect(entriesFromRows([null, { seq: 2 }, { seq: 2 }, { seq: 1 }]).entries.map((e) => e.seq)).toEqual([1, 2]);
    const plan = planEntryRowWrites(new Map(), [{ seq: 1 }, { seq: 1 }, null as never, { seq: -1 }]);
    expect(plan.insert.map((r) => r.seq)).toEqual([1]);
    expect(plan.skipped).toBe(3);
    expect(idb).toContain("validEntryRows(parsed.entries)");
    expect(idb).toContain("validEntryRows(req.result)");
  });
});
