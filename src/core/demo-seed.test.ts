// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { DEMO_ENTRIES } from "./demo-seed";
describe("demo seed", () => {
  it("every demo entry balances", () => {
    for (const e of DEMO_ENTRIES) {
      expect(e.lines.reduce((n, [, amount]) => n + amount, 0n)).toBe(0n);
    }
  });
});
