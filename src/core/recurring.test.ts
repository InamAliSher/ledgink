// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { advance, dueRecurring } from "./recurring";
describe("recurring invoices", () => {
  it("due filter and advance", () => {
    const r = { id: "1", contact: "Acme", description: "Retainer", amountMinor: 10000n,
      intervalDays: 30, nextDate: "2026-12-24" };
    expect(dueRecurring([r], "2026-12-24")).toHaveLength(1);
    expect(advance(r).nextDate).toBe("2027-01-23");
  });
});
