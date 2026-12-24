// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  bulkAction, globalSearch, PALETTE_ACTIONS, SAMPLE_COMPANIES,
  savedView, SHORTCUTS, USER_TEST_SCRIPT,
} from "./batch4";

describe("batch4", () => {
  it("samples shortcuts palette", () => {
    expect(Object.keys(SAMPLE_COMPANIES)).toEqual(["AU", "PK", "GB"]);
    expect(SHORTCUTS.length).toBeGreaterThan(4);
    expect(PALETTE_ACTIONS).toContain("bank");
    expect(USER_TEST_SCRIPT).toContain("Export backup");
  });
  it("search views bulk", () => {
    expect(globalSearch([{ title: "Rent bill", screen: "bills" }], "rent")).toHaveLength(1);
    expect(savedView("Overdue", "status=overdue").name).toBe("Overdue");
    expect(bulkAction([{ id: "1" }, { id: "2" }], ["2"], "approve")[0]?.done).toBe(true);
  });
});
