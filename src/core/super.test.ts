// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { superGuarantee, superLines } from "./super";
describe("super guarantee", () => {
  it("12 percent default, exact rounding", () => {
    expect(superGuarantee(1000000n)).toBe(120000n);
    expect(superGuarantee(33333n, 12)).toBe(4000n);
    expect(superLines("Ali", 120000n, () => "x").reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
});
