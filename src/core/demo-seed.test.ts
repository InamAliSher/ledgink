// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { DEMO_CONTACT_DETAILS, DEMO_ENTRIES, DEMO_ITEMS, demoBankLines } from "./demo-seed";
describe("demo seed", () => {
  it("every demo entry balances", () => {
    for (const e of DEMO_ENTRIES) {
      expect(e.lines.reduce((n, [, amount]) => n + amount, 0n)).toBe(0n);
    }
  });
});

describe("demo seed coverage", () => {
  it("has tax-coded sales and bank triage lines", () => {
    expect(DEMO_ENTRIES.some((e) => e.lines.some((l) => l[2] === "GST18" && l[3]))).toBe(true);
    let n = 0;
    const lines = demoBankLines("2026-12-27", () => `bank-${++n}`);
    expect(lines).toHaveLength(5);
    expect(lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(53350000n);
    expect(lines.some((l) => l.amountMinor < 0n)).toBe(true);
  });
});

describe("demo contact types", () => {
  it("seeds supplier as supplier", () => {
    expect(DEMO_CONTACT_DETAILS["City Supplies"]?.kind).toBe("supplier");
    expect(DEMO_CONTACT_DETAILS["Acme Design Co"]?.kind).toBe("customer");
  });
});

describe("demo inventory", () => {
  it("values seeded stock at 87,500", () => {
    expect(DEMO_ITEMS.reduce((n, i) => n + BigInt(i.quantity) * i.unitCostMinor, 0n)).toBe(8750000n);
  });
});
