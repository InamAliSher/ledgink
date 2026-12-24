// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { projectTotals } from "./projects";
describe("projects", () => {
  it("totals income and expense by project tag", () => {
    const entries = [{ lines: [
      { project: "Alpha", amountMinor: -100000n },
      { project: "Alpha", amountMinor: 30000n },
      { amountMinor: 5000n },
    ] }] as never[];
    const rows = projectTotals(entries);
    expect(rows[0]!.netMinor).toBe(70000n);
  });
});
