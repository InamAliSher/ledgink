// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { saftXml } from "./saft";
describe("saft", () => {
  it("master and entries", () => {
    const xml = saftXml([{ code: "1000", name: "Cash", role: "cash" }],
      [{ seq: 1, date: "2026-12-24", lines: [
        { account: "1000 Cash", description: "In", amountMinor: 5000n },
        { account: "4000 Sales", description: "Sale", amountMinor: -5000n }] }] as never,
      "My Books", "PKR");
    expect(xml).toContain("<NumberOfEntries>1</NumberOfEntries>");
    expect(xml).toContain("<DebitAmount><Amount>50.00</Amount>");
    expect(xml).toContain("<CreditAmount><Amount>50.00</Amount>");
  });
});
