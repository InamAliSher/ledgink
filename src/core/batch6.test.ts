// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  accountLedger, archiveContact, can, chartOrder, mergeContacts,
  moveAccount, nextNumber, PERIOD_CLOSE, rateHistory,
} from "./batch6";

describe("batch6", () => {
  it("contacts chart ledger", () => {
    expect(mergeContacts({ name: "A" }, { name: "B" }).mergedFrom).toEqual(["A", "B"]);
    expect(archiveContact({ name: "A" }).archived).toBe(true);
    expect(chartOrder([{ code: "1010" }, { code: "1000" }])[0]?.code).toBe("1000");
    expect(moveAccount(["a", "b"], 0, 1)).toEqual(["b", "a"]);
    expect(accountLedger([{ account: "1010", amountMinor: 5n }], "1010")[0]?.balanceMinor).toBe(5n);
  });
  it("numbering rates close roles", () => {
    expect(nextNumber("INV", 9)).toBe("INV-0010");
    expect(rateHistory([{ date: "2026-02-01", rate: "1" }, { date: "2026-01-01", rate: "2" }])[0]?.date)
      .toBe("2026-01-01");
    expect(PERIOD_CLOSE).toContain("Lock period");
    expect(can("viewer", "write")).toBe(false);
    expect(can("owner", "admin")).toBe(true);
  });
});
