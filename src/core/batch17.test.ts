// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { duplicateCheck, periodGuard, reportTotals } from "./batch17";
describe("batch17 audit depth", () => {
  it("duplicates period totals", () => {
    expect(duplicateCheck(["1", "1", "2"])).toEqual(["1"]);
    expect(periodGuard("2026-01-02", "2026-01-01").allowed).toBe(true);
    expect(periodGuard("2026-01-01", "2026-01-01").allowed).toBe(false);
    expect(reportTotals([{ amountMinor: 3n }, { amountMinor: -1n }])).toBe(2n);
  });
});
