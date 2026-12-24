// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { bookValue, depreciationLines, monthlyDepreciation, type FixedAsset } from "./assets";
import { proofTotals } from "./money";

const asset: FixedAsset = {
  id: "a1", name: "Laptop", costMinor: 24000000n, lifeYears: 4, monthsDepreciated: 0,
};

describe("fixed assets", () => {
  it("straight-line monthly depreciation and book value", () => {
    expect(monthlyDepreciation(asset)).toBe(500000n);
    expect(bookValue({ ...asset, monthsDepreciated: 12 })).toBe(18000000n);
    let n = 0;
    const lines = depreciationLines(asset, () => `d-${++n}`);
    expect(proofTotals(lines).balanced).toBe(true);
    expect(() => depreciationLines({ ...asset, monthsDepreciated: 48 }, () => "x"))
      .toThrow(/fully depreciated/);
  });
});

import { acquisitionLines } from "./assets";
describe("acquisition", () => {
  it("balances against bank", () => {
    expect(acquisitionLines("Laptop", 100000n, "1010 Bank — Main", () => "x")
      .reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
});
