// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { convertMinor, parseRate } from "./fx";

describe("fx conversion", () => {
  it("converts exactly with half-up rounding once", () => {
    expect(convertMinor(10000n, "278.50")).toBe(2785000n); // USD 100 -> PKR
    expect(convertMinor(-10000n, "278.50")).toBe(-2785000n);
    expect(convertMinor(1n, "0.5")).toBe(1n); // half up
    expect(convertMinor(3n, "0.333")).toBe(1n);
    expect(parseRate("abc")).toBeNull();
    expect(() => convertMinor(100n, "0")).toThrow();
  });
});

import { fxPaymentLines } from "./fx";
describe("fx payment", () => {
  it("gain balances", () => {
    const lines = fxPaymentLines("invoice", "INV-1", 10000n, "278.50", "280.00", () => "x");
    expect(lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
    expect(lines.at(-1)?.account).toContain("4900");
  });
});

describe("fx payment base amounts", () => {
  it("carries foreign amount and rate, balances with realised FX", () => {
    let n = 0;
    const lines = fxPaymentLines("invoice", "INV-1", 10000n, "278.50", "280.00", () => `l${++n}`);
    expect(lines[0]?.foreignMinor).toBe(10000n);
    expect(lines[0]?.fxRate).toBe("280.00");
    expect(lines.reduce((sum, l) => sum + l.amountMinor, 0n)).toBe(0n);
  });
});

describe("fx borders", () => {
  it("refuses unreadable exponents, kinds and non-positive payments", () => {
    expect(() => convertMinor(100n, "2", 2.5)).toThrow(/exponent/);
    expect(() => convertMinor(100n, "2", 0, 99)).toThrow(/exponent/);
    expect(convertMinor(100n, "2", 0, 3)).toBe(200000n);
    expect(() => fxPaymentLines("quote", "Q-1", 100n, "2", "2", () => "x")).toThrow(/invoice or bill/);
    expect(() => fxPaymentLines("invoice", "INV-1", 0n, "2", "2", () => "x")).toThrow(/positive/);
    expect(() => fxPaymentLines("bill", "B-1", -100n, "2", "2", () => "x")).toThrow(/positive/);
  });
});
