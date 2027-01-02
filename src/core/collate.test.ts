// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { compareNames } from "./collate";
import { projectTotals } from "./projects";
import { lowStockItems } from "./inventory";
import { profitLoss } from "./reports";
import type { PostedEntry } from "./ledger";

describe("core display sorts follow the interface locale", () => {
  it("collates by the given locale, numbers naturally", () => {
    const de = compareNames("de-DE");
    // German phone-book order places Ä with A, before B.
    expect(["Berta", "Ärger", "Anna"].sort(de)).toEqual(["Anna", "Ärger", "Berta"]);
    expect(["item10", "item2"].sort(compareNames("en-AU"))).toEqual(["item2", "item10"]);
  });
  it("project totals, low stock and report lines sort by locale", () => {
    const entry = (project: string): PostedEntry => ({
      seq: 1, id: project, idempotencyKey: project, date: "2027-01-01",
      currency: "PKR", hash: "", prevHash: "", postedAt: "2027-01-01T00:00:00Z", reversesSeq: null, attachments: [],
      lines: [{ id: "l", account: "4000 Sales", description: "", amountMinor: -100n, project }],
    });
    expect(projectTotals([entry("Zulu"), entry("Ära")], "de-DE").map((r) => r.project))
      .toEqual(["Ära", "Zulu"]);
    const items = [
      { id: "1", sku: "B-2", name: "", quantity: 1, unitCostMinor: 0n },
      { id: "2", sku: "Ä-1", name: "", quantity: 1, unitCostMinor: 0n },
    ];
    expect(lowStockItems(items, 5, "de-DE").map((i) => i.sku)).toEqual(["Ä-1", "B-2"]);
    const pl = profitLoss([entry("x")], [], "", "", "de-DE");
    expect(pl.income.map((l) => l.account)).toEqual(["4000 Sales"]);
  });
});
