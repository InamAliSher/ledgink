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
