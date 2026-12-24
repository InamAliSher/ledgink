// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { filterCommands } from "./palette";
describe("palette", () => {
  it("filters commands", () => {
    expect(filterCommands("bas")[0]?.label).toContain("BAS");
    expect(filterCommands("").length).toBeGreaterThan(8);
    expect(filterCommands("zzzz")).toHaveLength(0);
  });
});
