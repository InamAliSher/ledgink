// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { panelGroupsForSection } from "./use-panels";
describe("lazy panels per section", () => {
  it("journal/dashboard load core only", () => {
    expect(panelGroupsForSection("journal")).toEqual(["core"]);
    expect(panelGroupsForSection("dashboard")).toEqual(["core"]);
  });
  it("each section loads only its group plus core", () => {
    expect(panelGroupsForSection("bank")).toEqual(["core", "bank"]);
    expect(panelGroupsForSection("invoices")).toEqual(["core", "sales"]);
    expect(panelGroupsForSection("reports")).toEqual(["core", "books"]);
    expect(panelGroupsForSection("settings")).toEqual(["core", "settings"]);
  });
  it("unknown section loads all groups (safe fallback)", () => {
    expect(panelGroupsForSection("mystery")).toHaveLength(5);
  });
});
