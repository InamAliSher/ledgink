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

describe("asset salvage", () => {
  it("depreciates to salvage exactly in final month", () => {
    const asset: FixedAsset = { id: "a", name: "Van", costMinor: 100001n,
      lifeYears: 1 / 12, monthsDepreciated: 0, salvageMinor: 1n };
    expect(depreciationLines(asset, () => "x")[0]?.amountMinor).toBe(100000n);
    expect(bookValue({ ...asset, monthsDepreciated: 1 })).toBe(1n);
    expect(() => depreciationLines({ ...asset, monthsDepreciated: 1 }, () => "x"))
      .toThrow("fully depreciated");
  });
});

describe("small-asset depreciation exact remainder spreading", () => {
  it("remainder minor units spread one per early month, never a zero month", () => {
    // 100 minor over 48 months: 2/month base + 4 remainder.
    const small: FixedAsset = { id: "s", name: "Mouse", costMinor: 100n, lifeYears: 4, monthsDepreciated: 0 };
    const amounts: bigint[] = [];
    let current = small;
    for (let i = 0; i < 48; i++) {
      const amount = depreciationLines(current, () => "x")[0]!.amountMinor;
      amounts.push(amount);
      current = { ...current, monthsDepreciated: current.monthsDepreciated + 1 };
      expect(bookValue(current)).toBe(100n - amounts.reduce((n, a) => n + a, 0n));
    }
    expect(amounts.slice(0, 4)).toEqual([3n, 3n, 3n, 3n]);
    expect(amounts.every((a) => a > 0n)).toBe(true);
    expect(amounts.reduce((n, a) => n + a, 0n)).toBe(100n);
    expect(bookValue(current)).toBe(0n);
  });
  it("depreciable below month count reaches salvage with no zero posting", () => {
    const tiny: FixedAsset = { id: "t", name: "Cable", costMinor: 10n, lifeYears: 1, monthsDepreciated: 0, salvageMinor: 0n };
    expect(monthlyDepreciation(tiny)).toBe(1n);
    expect(bookValue({ ...tiny, monthsDepreciated: 10 })).toBe(0n);
    expect(() => depreciationLines({ ...tiny, monthsDepreciated: 10 }, () => "x")).toThrow(/fully depreciated/);
  });
  it("validates inputs and clamps book value at salvage", () => {
    const base: FixedAsset = { id: "v", name: "Van", costMinor: 1000n, lifeYears: 1, monthsDepreciated: 0 };
    expect(() => depreciationLines({ ...base, costMinor: 0n }, () => "x")).toThrow(/Asset needs/);
    expect(() => depreciationLines({ ...base, lifeYears: Number.NaN }, () => "x")).toThrow(/Asset needs/);
    expect(() => depreciationLines({ ...base, monthsDepreciated: -1 }, () => "x")).toThrow(/Asset needs/);
    expect(() => depreciationLines({ ...base, salvageMinor: 1000n }, () => "x")).toThrow(/Asset needs/);
    expect(() => depreciationLines({ ...base, salvageMinor: -1n }, () => "x")).toThrow(/Asset needs/);
    expect(bookValue({ ...base, salvageMinor: 5000n })).toBe(1000n);
    expect(() => acquisitionLines("Van", 0n, "1010 Bank — Main", () => "x")).toThrow(/Asset needs/);
  });
});
