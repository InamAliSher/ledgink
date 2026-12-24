// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { makePayslip } from "./payslip";
describe("payslip", () => {
  it("net is gross less tax, super on top", () => {
    const p = makePayslip("Ali", 1000000n, 150000n, 120000n);
    expect(p.netMinor).toBe(850000n);
    expect(() => makePayslip("Ali", 100n, 200n, 0n)).toThrow();
  });
});
