// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { panelGroupsForSection } from "./use-panels";
describe("lazy panels per section", () => {
  it("journal loads core only", () => {
    expect(panelGroupsForSection("journal")).toEqual(["core"]);
  });
  it("every section loads every group it renders", () => {
    // Dashboard renders cashflow (books) and reminders (sales);
    // invoices render timesheets (books); bills render the receipt
    // panel (bank); inventory renders price list and barcode search
    // (sales); accounts render chart import (bank). A missing group
    // leaves those panels on the loading placeholder for good.
    expect(panelGroupsForSection("dashboard")).toEqual(["core", "sales", "books"]);
    expect(panelGroupsForSection("invoices")).toEqual(["core", "sales", "books"]);
    expect(panelGroupsForSection("bills")).toEqual(["core", "sales", "bank"]);
    expect(panelGroupsForSection("inventory")).toEqual(["core", "sales", "books"]);
    expect(panelGroupsForSection("accounts")).toEqual(["core", "sales", "bank"]);
    expect(panelGroupsForSection("orders")).toEqual(["core", "sales"]);
    expect(panelGroupsForSection("contacts")).toEqual(["core", "sales"]);
    expect(panelGroupsForSection("bank")).toEqual(["core", "bank"]);
    expect(panelGroupsForSection("reports")).toEqual(["core", "books"]);
    expect(panelGroupsForSection("assets")).toEqual(["core", "books"]);
    expect(panelGroupsForSection("payroll")).toEqual(["core", "books"]);
    expect(panelGroupsForSection("tax")).toEqual(["core", "books"]);
    expect(panelGroupsForSection("settings")).toEqual(["core", "settings"]);
  });
  it("unknown section loads all groups (safe fallback)", () => {
    expect(panelGroupsForSection("mystery")).toHaveLength(5);
  });
});
