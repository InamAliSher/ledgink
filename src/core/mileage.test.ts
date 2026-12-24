// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { mileageAmountMinor, mileageLines } from "./mileage";
describe("mileage", () => {
  it("exact amount and balanced journal", () => {
    expect(mileageAmountMinor("42.5", 8800n)).toBe(374000n);
    const lines = mileageLines("Ali", "Client visit", "42.5", 374000n, () => "x");
    expect(lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
});
